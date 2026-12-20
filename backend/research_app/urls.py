from django.urls import path
from .views import AllResearch, AResearch

urlpatterns = [
    path('', AllResearch.as_view(), name='all_research'),
    path('<int:research_id>/', AResearch.as_view(), name='a_research'),
]
