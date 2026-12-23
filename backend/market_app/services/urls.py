import re

_WEB_URL = re.compile(r'^https?://', re.IGNORECASE)


def safe_web_url(value):
  """Return the URL only if it is a plain http(s) link, else None. Provider data is untrusted: a
  javascript: or data: link must never reach the browser as an href."""
  return value if isinstance(value, str) and _WEB_URL.match(value.strip()) else None
