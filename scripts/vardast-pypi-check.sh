#!/bin/sh
if [ "$VERCEL_ENV" != "preview" ] || [ "$VERCEL_GIT_COMMIT_REF" != "vardast-pypi-check" ]; then
  exit 0
fi

if ! command -v python3 >/dev/null; then
  echo "[vardast-pypi] Python unavailable"
  exit 0
fi

check_dir=$(mktemp -d)
if python3 -m pip install --quiet --disable-pip-version-check --target "$check_dir" vardast==0.1.0 >/dev/null 2>&1; then
  PYTHONPATH="$check_dir" python3 scripts/vardast-pypi-check.py
else
  echo "[vardast-pypi] SDK install failed"
fi
