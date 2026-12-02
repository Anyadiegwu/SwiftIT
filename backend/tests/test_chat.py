from uuid import uuid4

from app.services.chat import make_title
from httpx import AsyncClient

from tests.conftest import FakeLLM, profile_payload, register


async def test_chat_requires_authentication(client: AsyncClient) -> None:
    response = await client.get("/api/v1/chat/sessions")

    assert response.status_code == 401


async def test_create_session_stores_the_first_exchange(
    client: AsyncClient, llm: FakeLLM
) -> None:
    await register(client)

    response = await client.post(
        "/api/v1/chat/sessions", json={"content": "  Review my resume  "}
    )

    assert response.status_code == 201
    body = response.json()
    assert body["title"] == "Review my resume"
    assert [message["role"] for message in body["messages"]] == ["user", "assistant"]
    assert body["messages"][0]["content"] == "Review my resume"
    assert body["messages"][1]["content"] == llm.reply


async def test_sessions_are_listed_newest_activity_first(client: AsyncClient) -> None:
    await register(client)
    first = (
        await client.post("/api/v1/chat/sessions", json={"content": "First topic"})
    ).json()
    second = (
        await client.post("/api/v1/chat/sessions", json={"content": "Second topic"})
    ).json()

    listed = (await client.get("/api/v1/chat/sessions")).json()
    assert [item["id"] for item in listed] == [second["id"], first["id"]]
    assert "messages" not in listed[0]

    await client.post(
        f"/api/v1/chat/sessions/{first['id']}/messages", json={"content": "More"}
    )
    reordered = (await client.get("/api/v1/chat/sessions")).json()
    assert [item["id"] for item in reordered] == [first["id"], second["id"]]


async def test_send_message_appends_exchange_and_sends_history(
    client: AsyncClient, llm: FakeLLM
) -> None:
    await register(client)
    session = (
        await client.post("/api/v1/chat/sessions", json={"content": "Hello"})
    ).json()

    response = await client.post(
        f"/api/v1/chat/sessions/{session['id']}/messages",
        json={"content": "I want Python roles"},
    )

    assert response.status_code == 201
    body = response.json()
    assert body["userMessage"]["content"] == "I want Python roles"
    assert body["assistantMessage"]["role"] == "assistant"
    _, history = llm.calls[-1]
    assert [(item.role, item.content) for item in history] == [
        ("user", "Hello"),
        ("assistant", llm.reply),
        ("user", "I want Python roles"),
    ]
    fetched = (await client.get(f"/api/v1/chat/sessions/{session['id']}")).json()
    assert len(fetched["messages"]) == 4


async def test_uploaded_document_is_attached_to_sent_message(
    client: AsyncClient,
) -> None:
    await register(client)
    session = (
        await client.post("/api/v1/chat/sessions", json={"content": "Hello"})
    ).json()
    upload = await client.post(
        f"/api/v1/chat/sessions/{session['id']}/documents",
        files={"files": ("brief.md", b"Project brief details", "text/markdown")},
    )
    assert upload.status_code == 201
    document = upload.json()[0]

    response = await client.post(
        f"/api/v1/chat/sessions/{session['id']}/messages",
        json={
            "content": "Can you read this?",
            "documentIds": [document["id"]],
        },
    )

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["userMessage"]["documents"][0]["fileName"] == "brief.md"
    assert body["assistantMessage"]["documents"] == []

    fetched = await client.get(f"/api/v1/chat/sessions/{session['id']}")
    assert fetched.status_code == 200
    assert fetched.json()["messages"][-2]["documents"][0]["id"] == document["id"]


async def test_system_prompt_includes_the_profile(
    client: AsyncClient, llm: FakeLLM
) -> None:
    await register(client)
    await client.put("/api/v1/profile", json=profile_payload())

    await client.post("/api/v1/chat/sessions", json={"content": "Help me"})

    system_prompt, _ = llm.calls[-1]
    assert "Ada Obi" in system_prompt
    assert "Software engineer at Acme Labs" in system_prompt


async def test_sessions_are_private_to_their_owner(
    client: AsyncClient, second_client: AsyncClient
) -> None:
    await register(client)
    await register(second_client, "grace@example.com")
    session = (
        await client.post("/api/v1/chat/sessions", json={"content": "Private"})
    ).json()

    read = await second_client.get(f"/api/v1/chat/sessions/{session['id']}")
    write = await second_client.post(
        f"/api/v1/chat/sessions/{session['id']}/messages", json={"content": "Hi"}
    )
    listed = await second_client.get("/api/v1/chat/sessions")

    assert read.status_code == 404
    assert write.status_code == 404
    assert listed.json() == []


async def test_unknown_session_returns_not_found(client: AsyncClient) -> None:
    await register(client)

    response = await client.get(f"/api/v1/chat/sessions/{uuid4()}")

    assert response.status_code == 404


async def test_provider_outage_returns_bad_gateway_and_saves_nothing(
    client: AsyncClient, llm: FakeLLM
) -> None:
    await register(client)
    llm.fail = True

    response = await client.post("/api/v1/chat/sessions", json={"content": "Hello"})

    assert response.status_code == 502
    assert (await client.get("/api/v1/chat/sessions")).json() == []


async def test_blank_messages_are_rejected(client: AsyncClient) -> None:
    await register(client)

    blank = await client.post("/api/v1/chat/sessions", json={"content": "   "})
    empty = await client.post("/api/v1/chat/sessions", json={"content": ""})

    assert blank.status_code == 422
    assert empty.status_code == 422


def test_make_title_collapses_whitespace_and_truncates() -> None:
    assert make_title("a   b\nc") == "a b c"
    long_title = make_title("word " * 40)
    assert len(long_title) == 60
    assert long_title.endswith("...")
