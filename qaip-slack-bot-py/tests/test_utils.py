from src.utils import remove_mention


def test_remove_mention():
    assert remove_mention("<@U12345678> Hello") == "Hello"
    assert remove_mention("Hello <@U12345678>") == "Hello"
    assert remove_mention("<@U12345678> Hello <@U87654321>") == "Hello"
    assert remove_mention("Hello") == "Hello"
    assert remove_mention("") == ""
