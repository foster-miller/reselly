from django.urls import path
from .views import Register, LogIn, LogOut, Me, ChangePassword

urlpatterns = [
    path("register/", Register.as_view(), name='register'),
    path("logout/", LogOut.as_view(), name='logout'),
    path("login/", LogIn.as_view(), name='login'),
    path("me/", Me.as_view(), name='me'),
    path("password/", ChangePassword.as_view(), name='change_password')
]
