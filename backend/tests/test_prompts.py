from app.services.prompts import build_system_prompt


def test_prompt_describes_the_tools_and_the_rules():
    prompt = build_system_prompt()
    assert "get_available_slots" in prompt and "book_appointment" in prompt
    assert "Never state, guess or promise a time" in prompt
    assert "only if book_appointment returned ok true" in prompt
    assert "BrightPath Consulting" in prompt


def test_prompt_contains_todays_date_in_india_time():
    assert "Today is " in build_system_prompt()
