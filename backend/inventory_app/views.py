from django.shortcuts import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status as s
from rest_framework.authentication import TokenAuthentication
from rest_framework.permissions import IsAuthenticated
from .models import InventoryItem
from .serializers import InventoryItemSerializer


class AllInventory(APIView):
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]

  def get(self, request):
    items = InventoryItem.objects.filter(owner=request.user).order_by('id')
    item_status = request.query_params.get('status')
    if item_status:
      items = items.filter(status__iexact=item_status)
    category = request.query_params.get('category')
    if category:
      items = items.filter(category__iexact=category)
    return Response(
      InventoryItemSerializer(items, many=True).data,
      status=s.HTTP_200_OK
    )

  def post(self, request):
    serializer = InventoryItemSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save(owner=request.user)
    return Response(serializer.data, status=s.HTTP_201_CREATED)


class AnInventoryItem(APIView):
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]

  def get(self, request, item_id):
    item = get_object_or_404(InventoryItem, id=item_id, owner=request.user)
    return Response(InventoryItemSerializer(item).data, status=s.HTTP_200_OK)

  def put(self, request, item_id):
    return self._update(request, item_id, partial=False)

  def patch(self, request, item_id):
    return self._update(request, item_id, partial=True)

  def _update(self, request, item_id, partial):
    item = get_object_or_404(InventoryItem, id=item_id, owner=request.user)
    serializer = InventoryItemSerializer(item, data=request.data, partial=partial)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data, status=s.HTTP_200_OK)

  def delete(self, request, item_id):
    item = get_object_or_404(InventoryItem, id=item_id, owner=request.user)
    item.delete()
    return Response(status=s.HTTP_204_NO_CONTENT)
