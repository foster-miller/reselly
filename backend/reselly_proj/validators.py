from rest_framework.serializers import ValidationError


def web_url_only(value):
  """Source links are shown as clickable links, so only plain http(s) addresses are allowed."""
  if value and not value.lower().startswith(('http://', 'https://')):
    raise ValidationError('Enter a link starting with http:// or https://')
  return value
