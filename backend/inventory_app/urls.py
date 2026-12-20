from django.urls import path
from .views import AllInventory, AnInventoryItem

urlpatterns = [
    path('', AllInventory.as_view(), name='all_inventory'),
    path('<int:item_id>/', AnInventoryItem.as_view(), name='an_inventory_item'),
]
