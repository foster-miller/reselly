from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from .serializers import ClientSerializer
from rest_framework.authtoken.models import Token
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status as s
from rest_framework.authentication import TokenAuthentication
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.throttling import ScopedRateThrottle

"""
You'll likely want about 4 classes in this views.py:
remember users are not CRUD so ensure to to allow for all user actions
"""

# Create your views here.
class Register(APIView):
  authentication_classes = []
  permission_classes = [AllowAny]
  
  def post(self, request):
    request_data = request.data.copy()
    client_serializer = ClientSerializer(
      data = request_data
    )
    client_serializer.is_valid(raise_exception=True)
    new_client = client_serializer.save()
    login(request, new_client)
    return Response(
      {"client":client_serializer.data["email"], "token":client_serializer.data["token"]},
      status=s.HTTP_201_CREATED
    )

class LogIn(APIView):
  authentication_classes = []
  permission_classes = [AllowAny]
  
  def post(self, request):
    email = request.data.get("email")
    password = request.data.get("password")
    
    errors = {}
    if not email:
      errors["email"] = ["Email is required."]
    if not password:
      errors["password"] = ["Password is required."]
    if errors:
      return Response (errors, status=s.HTTP_400_BAD_REQUEST)
    
    user = authenticate(request, email=email, password=password)
    if not user:
      return Response(
        {"detail":"No user matching credential or password"},
        status=s.HTTP_401_UNAUTHORIZED
      )
    login(request, user)  # activate login (start session)
    token, _ = Token.objects.get_or_create(user=user) # get token if existsor create
    return Response(
      {"client":user.email, "token":token.key},
      status=s.HTTP_200_OK
    )
  
class LogOut(APIView):
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]
  
  def post(self, request):
    user = request.user
    user.auth_token.delete()
    logout(request)
    return Response(status=s.HTTP_204_NO_CONTENT)

class Me(APIView):
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]
  throttle_scope = "account"

  def get_throttles(self):
    # Only account deletion checks the password, so only it is rate limited
    return [ScopedRateThrottle()] if self.request.method == "DELETE" else []
  
  def get(self, request):
    return Response(
      {"email":ClientSerializer(request.user).data["email"]}
    )
  
  def patch(self, request):
    # Only the email can change here. Passwords go through ChangePassword (which checks the old one).
    data = {"email": request.data["email"]} if hasattr(request.data, "get") and "email" in request.data else {}
    ser = ClientSerializer(
      request.user,
      data = data,
      partial = True
    )
    ser.is_valid(raise_exception=True)
    ser.save()
    return Response(
      {"email":ser.data["email"]}
    )

  def delete(self, request):
    # Deleting the account is destructive (cascades research, inventory, history, token): re-check the password
    password = request.data.get("password") if hasattr(request.data, "get") else None
    if not isinstance(password, str) or not request.user.check_password(password):
      return Response({"password":["Incorrect password."]}, status=s.HTTP_400_BAD_REQUEST)
    request.user.delete()
    return Response(status=s.HTTP_204_NO_CONTENT)

class ChangePassword(APIView):
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]
  throttle_classes = [ScopedRateThrottle]
  throttle_scope = "account"

  def post(self, request):
    user = request.user
    data = request.data if hasattr(request.data, "get") else {}
    old_password = data.get("old_password")
    new_password = data.get("new_password")
    if not isinstance(old_password, str) or not isinstance(new_password, str):
      return Response({"detail":"old_password and new_password must be text."}, status=s.HTTP_400_BAD_REQUEST)
    if not user.check_password(old_password):
      return Response({"old_password":["Incorrect password."]}, status=s.HTTP_400_BAD_REQUEST)
    try:
      validate_password(new_password, user)
    except DjangoValidationError as error:
      return Response({"new_password":list(error.messages)}, status=s.HTTP_400_BAD_REQUEST)
    with transaction.atomic():
      user.set_password(new_password)
      user.save()
      # Rotate the token so any other device using the old one is signed out
      Token.objects.filter(user=user).delete()
      token = Token.objects.create(user=user)
    return Response({"token":token.key}, status=s.HTTP_200_OK)
