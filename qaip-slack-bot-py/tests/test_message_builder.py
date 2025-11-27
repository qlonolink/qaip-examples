from src.message_builder import build_messages_from_thread


def test_build_messages_from_thread():
    bot_user_id = "U_BOT"
    replies_response = {
        "messages": [
            {"user": "U_USER", "text": "<@U_BOT> Hello"},
            {"user": "U_BOT", "text": "Hi there"},
            {"user": "U_USER", "text": "How are you?"},
        ]
    }

    messages = build_messages_from_thread(replies_response, bot_user_id)

    assert len(messages) == 3
    assert messages[0] == {"role": "user", "content": "Hello"}
    assert messages[1] == {"role": "assistant", "content": "Hi there"}
    assert messages[2] == {"role": "user", "content": "How are you?"}


def test_build_messages_from_thread_empty():
    bot_user_id = "U_BOT"
    replies_response = {"messages": []}
    messages = build_messages_from_thread(replies_response, bot_user_id)
    assert len(messages) == 0


def test_build_messages_from_thread_no_messages_key():
    bot_user_id = "U_BOT"
    replies_response = {}
    messages = build_messages_from_thread(replies_response, bot_user_id)
    assert len(messages) == 0


def test_build_messages_from_thread_ignore_empty_text():
    bot_user_id = "U_BOT"
    replies_response = {
        "messages": [
            {
                "user": "U_USER",
                "text": "<@U_BOT>",
            },  # Becomes empty after remove_mention
        ]
    }
    messages = build_messages_from_thread(replies_response, bot_user_id)
    assert len(messages) == 0
