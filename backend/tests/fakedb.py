"""A small in-memory stand-in for the Supabase client, used by the Phase 8 tests."""

from uuid import uuid4


class FakeResult:
    def __init__(self, data, count=None):
        self.data = data
        self.count = count


class FakeTable:
    def __init__(self, store, name):
        self.store, self.name = store, name
        self.op, self.payload = "select", None
        self.filters = []  # (column, kind, value)
        self.sort, self.desc, self.span, self.want_count = None, False, None, False

    def select(self, *args, count=None, **kwargs):
        self.op, self.want_count = "select", count is not None
        return self

    def insert(self, payload):
        self.op, self.payload = "insert", payload
        return self

    def update(self, payload):
        self.op, self.payload = "update", payload
        return self

    def eq(self, column, value):
        self.filters.append((column, "eq", value))
        return self

    def in_(self, column, values):
        self.filters.append((column, "in", list(values)))
        return self

    def is_(self, column, value):
        self.filters.append((column, "is", value))
        return self

    def order(self, column, desc=False, **kwargs):
        self.sort, self.desc = column, desc
        return self

    def limit(self, n):
        self.span = (0, n - 1)
        return self

    def range(self, start, end):
        self.span = (start, end)
        return self

    def _matches(self, row):
        for column, kind, value in self.filters:
            if kind == "eq" and row.get(column) != value:
                return False
            if kind == "in" and row.get(column) not in value:
                return False
            if kind == "is" and value == "null" and row.get(column) is not None:
                return False
        return True

    def execute(self):
        rows = self.store.setdefault(self.name, [])
        if self.op == "insert":
            row = {"id": str(uuid4()), **self.payload}
            rows.append(row)
            return FakeResult([row])
        found = [r for r in rows if self._matches(r)]
        if self.op == "update":
            for r in found:
                r.update(self.payload)
            return FakeResult(found)
        if self.sort:
            found.sort(key=lambda r: str(r.get(self.sort) or ""), reverse=self.desc)
        total = len(found)
        if self.span:
            found = found[self.span[0] : self.span[1] + 1]
        return FakeResult(found, total if self.want_count else None)


class FakeDB:
    def __init__(self, **tables):
        self.store = {name: list(rows) for name, rows in tables.items()}

    def table(self, name):
        return FakeTable(self.store, name)
