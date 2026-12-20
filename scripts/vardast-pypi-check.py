"""Read-only diagnostic for the isolated Vercel Preview branch."""

import os
import re
from uuid import UUID

from vardast import Vardast


def main():
    key = os.environ.get("VARDAST_API_KEY", "").strip()
    configured_id = os.environ.get("VARDAST_CHANNEL_ID", "").strip()
    if not key:
        print("[vardast-pypi] API key missing in Preview")
        return

    try:
        with Vardast(api_key=key, timeout=15) as client:
            channels = client.list_channels()
    except Exception as error:
        code = getattr(error, "status_code", None)
        status = f" HTTP {code}" if isinstance(code, int) else ""
        print(f"[vardast-pypi] list_channels failed{status}: {type(error).__name__}")
        return

    def is_api(channel):
        platform = channel.platform.upper()
        return platform in {"API", "PUBLIC_API", "WEB_API"} or channel.name.strip().casefold() == "api"

    api_channels = [channel for channel in channels if is_api(channel)]
    print(f"[vardast-pypi] configured ID in channel list: {any(c.id == configured_id for c in channels)}")
    print(f"[vardast-pypi] channel listing succeeded; API channels: {len(api_channels)}")
    print(f"[vardast-pypi] current ID is an API channel: {any(c.id == configured_id for c in api_channels)}")
    for channel in channels:
        platform = channel.platform.upper()
        if not re.fullmatch(r"[A-Z0-9_-]{1,32}", platform):
            platform = "OTHER"
        api_in_name = bool(re.search(r"\bAPI\b", channel.name, re.IGNORECASE))
        print(
            f"[vardast-pypi] platform: {platform}; configured: {channel.id == configured_id}; "
            f"API in name: {api_in_name}; "
            f"stopped: {channel.is_stopped}"
        )
    if len(api_channels) == 1:
        channel = api_channels[0]
        try:
            api_channel_id = UUID(channel.id)
        except (ValueError, TypeError):
            print("[vardast-pypi] API channel ID was not a UUID")
            return
        print(f"[vardast-pypi] API channel ID: {api_channel_id}; stopped: {channel.is_stopped}")


if __name__ == "__main__":
    main()
