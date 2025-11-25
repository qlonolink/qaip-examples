import re


def remove_mention(text: str) -> str:
    """
    Slackメッセージからメンション部分を削除する
    """
    return re.sub(r"<@[^>]+>", "", text).strip()
