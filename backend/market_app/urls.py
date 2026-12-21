from django.urls import path
from .views import MarketSearch, ActiveListings, SoldListings, UpcLookup, Profit

urlpatterns = [
    path('search/', MarketSearch.as_view(), name='market_search'),
    path('listings/active/', ActiveListings.as_view(), name='market_active'),
    path('listings/sold/', SoldListings.as_view(), name='market_sold'),
    path('upc/<str:upc>/', UpcLookup.as_view(), name='market_upc'),
    path('profit/', Profit.as_view(), name='market_profit'),
]
