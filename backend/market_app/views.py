import re
from decimal import Decimal, InvalidOperation
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle
from rest_framework.views import APIView
from django.conf import settings
from django.shortcuts import get_object_or_404
from rest_framework import status as s
from rest_framework.authentication import TokenAuthentication
from rest_framework.permissions import IsAuthenticated
from .models import SearchHistory
from .serializers import SearchHistorySerializer
from .services import ebay, soldcomps, upcitemdb, history
from .services.errors import MarketError
from .services.profit import calculate_profit, price_stats, DEFAULT_FEE_RATE


MAX_QUERY_LENGTH = 100
MAX_MONEY = Decimal('1000000')


class MarketBaseView(APIView):
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]
  throttle_classes = [UserRateThrottle]  # these views spend third-party API quota

  def get_query(self, request):
    query = (request.query_params.get('q') or '').strip()
    if not query:
      return None, Response({'q': ['This query parameter is required.']}, status=s.HTTP_400_BAD_REQUEST)
    if len(query) > MAX_QUERY_LENGTH:
      return None, Response(
        {'q': [f'Must be at most {MAX_QUERY_LENGTH} characters.']},
        status=s.HTTP_400_BAD_REQUEST
      )
    return query, None

  def error_response(self, error):
    return Response({'detail': error.detail}, status=error.status_code)


class ActiveListings(MarketBaseView):
  def get(self, request):
    query, bad = self.get_query(request)
    if bad:
      return bad
    try:
      listings = ebay.search_active(query)
    except MarketError as error:
      return self.error_response(error)
    return Response({'query': query, 'listings': listings, 'stats': price_stats(listings)}, status=s.HTTP_200_OK)


class SoldListings(MarketBaseView):
  def get(self, request):
    query, bad = self.get_query(request)
    if bad:
      return bad
    try:
      listings = soldcomps.search_sold(query)
    except MarketError as error:
      return self.error_response(error)
    return Response({'query': query, 'listings': listings, 'stats': price_stats(listings)}, status=s.HTTP_200_OK)


class MarketSearch(MarketBaseView):
  """Active and sold listings side by side, with price stats for comparison."""

  def get(self, request):
    query, bad = self.get_query(request)
    if bad:
      return bad
    result = {'query': query}
    errors = {}
    for name, search in (('active', ebay.search_active), ('sold', soldcomps.search_sold)):
      try:
        listings = search(query)
        result[name] = {'listings': listings, 'stats': price_stats(listings)}
      except MarketError as error:
        # One provider failing should not hide the other's results
        result[name] = None
        errors[name] = error.detail
    if len(errors) == 2:
      return Response(
        {'detail': 'Market data providers are unavailable', 'errors': errors},
        status=s.HTTP_502_BAD_GATEWAY
      )
    if errors:
      result['errors'] = errors
    history.record(request.user, 'search', query)
    return Response(result, status=s.HTTP_200_OK)


class UpcLookup(MarketBaseView):
  def get(self, request, upc):
    # <str:upc>, not <int:upc>: barcodes can start with 0. ASCII digits only.
    if not re.fullmatch(r'[0-9]{8,14}', upc):
      return Response({'upc': ['Enter an 8 to 14 digit barcode.']}, status=s.HTTP_400_BAD_REQUEST)
    try:
      product = upcitemdb.lookup_upc(upc)
    except MarketError as error:
      return self.error_response(error)
    history.record(request.user, 'upc', upc, product.get('title') or '')
    return Response(product, status=s.HTTP_200_OK)


class Profit(MarketBaseView):
  def get(self, request):
    params = request.query_params
    errors = {}
    values = {}
    for field in ('purchase_price', 'expected_resale_price'):
      if field not in params:
        errors[field] = ['This query parameter is required.']
    for field, default in (('purchase_price', None), ('expected_resale_price', None),
                           ('shipping', '0'), ('fee_rate', str(DEFAULT_FEE_RATE))):
      raw = params.get(field, default)
      if raw is None:
        continue
      try:
        value = Decimal(raw)
        if not value.is_finite() or value < 0 or value > MAX_MONEY:
          raise InvalidOperation
        values[field] = value
      except InvalidOperation:
        errors[field] = [f'Must be a number between 0 and {MAX_MONEY}.']
    if 'fee_rate' in values and values['fee_rate'] > 1:
      errors['fee_rate'] = ['Must be between 0 and 1.']
    if errors:
      return Response(errors, status=s.HTTP_400_BAD_REQUEST)
    return Response(calculate_profit(**values), status=s.HTTP_200_OK)


class MarketStatus(MarketBaseView):
  # Which data sources are live: booleans only, never the keys themselves
  def get(self, request):
    return Response({
      'mock': settings.MARKET_USE_MOCKS,
      'providers': {
        'ebay': bool(settings.EBAY_CLIENT_ID and settings.EBAY_CLIENT_SECRET),
        'soldcomps': bool(settings.SOLDCOMPS_API_KEY),
        'upcitemdb': True,  # works without a key via the free trial endpoint
      },
    }, status=s.HTTP_200_OK)


class HistoryBaseView(APIView):
  # Local data only (no third-party quota), so no market throttle
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]


class AllHistory(HistoryBaseView):
  def get(self, request):
    entries = SearchHistory.objects.filter(owner=request.user)[:20]
    return Response(SearchHistorySerializer(entries, many=True).data, status=s.HTTP_200_OK)

  def delete(self, request):
    SearchHistory.objects.filter(owner=request.user).delete()
    return Response(status=s.HTTP_204_NO_CONTENT)


class AHistoryEntry(HistoryBaseView):
  def delete(self, request, history_id):
    entry = get_object_or_404(SearchHistory, id=history_id, owner=request.user)
    entry.delete()
    return Response(status=s.HTTP_204_NO_CONTENT)
