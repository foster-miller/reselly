from django.urls import path
from .views import AllInventory, AnInventoryItem, AllListings, AListing

urlpatterns = [
    path('', AllInventory.as_view(), name='all_inventory'),
    path('<int:item_id>/', AnInventoryItem.as_view(), name='an_inventory_item'),
    path('<int:item_id>/listings/', AllListings.as_view(), name='all_listings'),
    path('<int:item_id>/listings/<int:listing_id>/', AListing.as_view(), name='a_listing'),
]
