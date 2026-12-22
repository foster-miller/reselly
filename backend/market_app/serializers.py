from rest_framework.serializers import ModelSerializer
from .models import SearchHistory


class SearchHistorySerializer(ModelSerializer):
  class Meta:
    model = SearchHistory
    fields = ['id', 'kind', 'query', 'title', 'searched_at']
    read_only_fields = fields
