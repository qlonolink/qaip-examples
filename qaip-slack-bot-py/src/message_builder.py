from slack_sdk.web.async_slack_response import AsyncSlackResponse
from qaip.types.client_completion_params import Message

from src.utils import remove_mention


def build_messages_from_thread(
    replies_response: AsyncSlackResponse, bot_user_id: str | None
) -> list[Message]:
    """
    Slackスレッドの履歴からQAIP用のメッセージ配列を構築
    """
    messages: list[Message] = []

    if not replies_response.get("messages"):
        return messages

    for msg in replies_response["messages"]:
        msg_text = msg.get("text", "") or ""

        # ボットのメッセージは assistant、それ以外は user
        if msg.get("user") == bot_user_id:
            messages.append(
                {
                    "role": "assistant",
                    "content": msg_text,
                }
            )
        else:
            # メンションを削除してユーザーメッセージとして追加
            clean_text = remove_mention(msg_text)
            if clean_text:
                messages.append(
                    {
                        "role": "user",
                        "content": clean_text,
                    }
                )

    return messages
