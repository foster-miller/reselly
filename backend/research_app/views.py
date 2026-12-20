from django.shortcuts import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status as s
from rest_framework.authentication import TokenAuthentication
from rest_framework.permissions import IsAuthenticated
from .models import SavedResearch
from .serializers import SavedResearchSerializer


class AllResearch(APIView):
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]

  def get(self, request):
    research = SavedResearch.objects.filter(owner=request.user).order_by('id')
    category = request.query_params.get('category')
    if category:
      research = research.filter(category__iexact=category)
    return Response(
      SavedResearchSerializer(research, many=True).data,
      status=s.HTTP_200_OK
    )

  def post(self, request):
    serializer = SavedResearchSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save(owner=request.user)
    return Response(serializer.data, status=s.HTTP_201_CREATED)


class AResearch(APIView):
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]

  def get(self, request, research_id):
    research = get_object_or_404(SavedResearch, id=research_id, owner=request.user)
    return Response(SavedResearchSerializer(research).data, status=s.HTTP_200_OK)

  def put(self, request, research_id):
    return self._update(request, research_id, partial=False)

  def patch(self, request, research_id):
    return self._update(request, research_id, partial=True)

  def _update(self, request, research_id, partial):
    research = get_object_or_404(SavedResearch, id=research_id, owner=request.user)
    serializer = SavedResearchSerializer(research, data=request.data, partial=partial)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data, status=s.HTTP_200_OK)

  def delete(self, request, research_id):
    research = get_object_or_404(SavedResearch, id=research_id, owner=request.user)
    research.delete()
    return Response(status=s.HTTP_204_NO_CONTENT)
