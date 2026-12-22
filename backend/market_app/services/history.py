import logging
from django.utils import timezone
from ..models import SearchHistory

MAX_HISTORY = 50  # newest entries kept per user
logger = logging.getLogger(__name__)


def record(user, kind, query, title=''):
  """Remember a successful search or barcode lookup. Repeating one moves it to the top.

  Never raises: a history problem must not turn an already-paid successful lookup into an error.
  """
  try:
    _record(user, kind, query, (title or '')[:255])
  except Exception as error:
    logger.warning('Could not record search history: %s', type(error).__name__)


def _record(user, kind, query, title):
  entry = SearchHistory.objects.filter(owner=user, kind=kind, query__iexact=query).first()
  if entry:
    entry.query = query
    entry.title = title or entry.title
    entry.searched_at = timezone.now()
    entry.save()
  else:
    SearchHistory.objects.create(owner=user, kind=kind, query=query, title=title)
  stale = SearchHistory.objects.filter(owner=user).values_list('id', flat=True)[MAX_HISTORY:]
  SearchHistory.objects.filter(id__in=list(stale)).delete()
