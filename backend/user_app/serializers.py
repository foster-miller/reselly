from rest_framework.serializers import ModelSerializer, SerializerMethodField
from .models import Client, Token

class ClientSerializer(ModelSerializer):
  token = SerializerMethodField()

  class Meta:
    model = Client
    fields = ['email', 'password', 'token']
    extra_kwargs = {
      "password": {"write_only":True},
      "token": {"read_only":True}
    }
    
  def create(self, validated_data):
    client = Client.objects.create_user(**validated_data)
    return client
  
  def update(self, client, validated_data):
    new_password = validated_data.pop("password", None)
    if new_password:
      client.set_password(new_password)
    return super().update(client, validated_data)
    
  def get_token(self, client):
    return client.auth_token.key