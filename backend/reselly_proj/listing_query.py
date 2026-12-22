from django.db.models import Q
from rest_framework.response import Response
from rest_framework import status as s

MAX_SEARCH_LENGTH = 100


def search_and_order(queryset, params, allowed_ordering):
  """Apply ?search= (product name or source contains) and ?ordering= (whitelisted field, optional leading '-').

  Returns (queryset, error_response). error_response is None when the parameters are valid.
  Ties are broken by id so pages are stable.
  """
  search = (params.get('search') or '').strip()
  if len(search) > MAX_SEARCH_LENGTH:
    return None, Response({'search': [f'Must be at most {MAX_SEARCH_LENGTH} characters.']}, status=s.HTTP_400_BAD_REQUEST)
  if search:
    queryset = queryset.filter(Q(product_name__icontains=search) | Q(details__icontains=search) | Q(source__icontains=search))
  ordering = params.get('ordering')
  if ordering:
    if ordering.removeprefix('-') not in allowed_ordering:
      return None, Response(
        {'ordering': [f"Must be one of: {', '.join(allowed_ordering)} (prefix with '-' for descending)."]},
        status=s.HTTP_400_BAD_REQUEST
      )
    return queryset.order_by(ordering, 'id'), None
  return queryset.order_by('id'), None
