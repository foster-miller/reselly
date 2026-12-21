class MarketError(Exception):
  """Raised by provider clients; views turn it into a JSON error response."""

  def __init__(self, detail, status_code=502):
    super().__init__(detail)
    self.detail = detail
    self.status_code = status_code
