"""Regression tests for the game controls without running a renderer."""

import os

from playwright.sync_api import sync_playwright

URL = os.environ.get("GAME_URL", os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/"))


def point(page, selector, finger=1, dx=0, dy=0):
    box = page.locator(selector).bounding_box()
    return dict(
        id=finger,
        x=box["x"] + box["width"] / 2 + dx,
        y=box["y"] + box["height"] / 2 + dy,
    )


def check(page, x=0, z=0, attack=False, dash=False, burst=False, skill=False):
    state = page.evaluate("padInput.read()")
    assert abs(state["x"] - x) < 0.02 and abs(state["z"] - z) < 0.02, state
    assert state["skill"] == skill, state
    assert (state["attack"], state["dash"], state["burst"]) == (
        attack,
        dash,
        burst,
    ), state
    if x == z == 0:
        pad, nub = point(page, "#pad"), point(page, "#nub")
        assert all(abs(pad[k] - nub[k]) < 1 for k in ("x", "y")), (pad, nub)


def fingers(page):
    session = page.context.new_cdp_session(page)

    def send(kind, *touches):
        session.send(
            "Input.dispatchTouchEvent", {"type": kind, "touchPoints": list(touches)}
        )

    stick, button = point(page, "#pad"), point(page, "#attack", finger=2)
    send("touchStart", stick)
    send("touchMove", dict(stick, y=stick["y"] - 2))
    check(page)  # A small movement inside the dead zone.
    outside = dict(stick, y=stick["y"] - 165)
    send("touchMove", outside)
    check(page, z=-1)
    send("touchStart", outside, button)
    check(page, z=-1, attack=True)
    check(page, z=-1, attack=True)

    # CDP touchEnd lifts every finger. Dispatch only the stick's end with
    # the actual live Touch objects to model staggered releases on iOS.
    page.evaluate("""() => {
        const [stick, attack] = window.contacts;
        stick.target.dispatchEvent(new TouchEvent('touchend', {
            bubbles: true, touches: [attack], changedTouches: [stick]
        }));
    }""")
    check(page, attack=True)
    check(page, attack=True)
    send("touchEnd")
    check(page)

    send("touchStart", stick)
    send("touchMove", outside)
    check(page, z=-1)
    send("touchCancel")
    check(page)

    # If an end event went missing, the next contact list must evict the
    # old identifier and retain only the button that is still pressed.
    send("touchStart", stick)
    send("touchMove", outside)
    send("touchStart", outside, button)
    check(page, z=-1, attack=True)
    page.evaluate("""() => {
        const active = window.contacts[1];
        active.target.dispatchEvent(new TouchEvent('touchmove', {
            bubbles: true, touches: [active], changedTouches: [active]
        }));
    }""")
    check(page, attack=True)
    send("touchEnd")
    check(page)
    # A consumable is a one-shot event even while attack and stick remain held.
    for i, item in enumerate(("mend", "ward", "haste")):
        tap = point(page, "#" + item, finger=3)
        send("touchStart", stick)
        send("touchMove", outside)
        send("touchStart", outside, button)
        send("touchStart", outside, button, tap)
        state = page.evaluate("padInput.read()")
        assert (
            state.get("item") == item and state["attack"] and state["z"] < -0.99
        ), state
        assert not page.evaluate("padInput.read().item")
        send("touchEnd")
        check(page)
    session.detach()
    for skill in ("dash", "attack", "burst", "skill"):
        page.locator("#" + skill).tap()
        check(page, **{skill: True})
        check(page)


def zoom_events(page, blocked):
    # Safari gestures arrive independently of the native touch list.
    result = page.evaluate("""() => {
        const play = document.querySelector('#play');
        const options = {cancelable: true, bubbles: true};
        const wheel = init => !play.dispatchEvent(new WheelEvent('wheel', {...options, ...init}));
        const gestures = ['gesturestart', 'gesturechange', 'gestureend'].map(type =>
            !document.dispatchEvent(new Event(type, options)));
        return {
            gestures, wheel: wheel({}), ctrl: wheel({ctrlKey: true}), meta: wheel({metaKey: true}),
            double: !play.dispatchEvent(new MouseEvent('dblclick', options)),
            locked: getComputedStyle(document.querySelector('#game')).touchAction === 'none',
        };
    }""")
    assert result == dict(
        gestures=[blocked] * 3,
        wheel=False,
        ctrl=blocked,
        meta=blocked,
        double=blocked,
        locked=blocked,
    ), result


def pinch_and_tap(page):
    before = page.evaluate("visualViewport.scale")
    session = page.context.new_cdp_session(page)
    centre = point(page, "#game")
    for distance in (20, 40, 72, 110):
        points = [dict(centre, id=i + 2, x=centre["x"] + i * distance) for i in (-1, 1)]
        session.send(
            "Input.dispatchTouchEvent",
            {
                "type": "touchStart" if distance == 20 else "touchMove",
                "touchPoints": points,
            },
        )
    session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    session.detach()
    page.evaluate(
        "() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))"
    )
    assert page.evaluate("visualViewport.scale") == before
    check(page)

    # Check cancellation even on browsers where CSS already prevents zoom.
    result = page.evaluate("""() => {
        padInput.reset();
        const game = document.querySelector('#game');
        const contact = id => new Touch({identifier: id, target: game, clientX: 55, clientY: 45});
        const send = (type, touches, changedTouches) => !game.dispatchEvent(new TouchEvent(type,
            {touches, changedTouches, cancelable: true, bubbles: true}));
        const a = contact(1), b = contact(2);
        return [send('touchstart', [a, b], [a, b]), send('touchmove', [a, b], [b]),
            send('touchend', [], [a]), send('touchend', [], [a])];
    }""")
    assert result == [True, True, False, True], result
    # The second tap must still deliver the action and a nearby menu tap
    # must retain its native click.
    for _ in range(2):
        page.locator("#attack").tap()
        check(page, attack=True)
        check(page)
    page.evaluate("""() => {
        window.menuTaps = 0;
        document.querySelector('#pause').addEventListener('click', () => window.menuTaps++, {once:true});
    }""")
    page.locator("#pause").tap()
    assert page.evaluate("menuTaps") == 1


def pointer(page):
    stick = point(page, "#pad")
    page.mouse.move(stick["x"], stick["y"])
    page.mouse.down()
    page.mouse.move(stick["x"] + 180, stick["y"])
    check(page, x=1)
    page.mouse.up()
    check(page)

    def dispatch(kind, buttons=1, target="body"):
        page.locator(target).dispatch_event(
            kind,
            {
                "pointerType": "mouse",
                "pointerId": 51,
                "button": 0,
                "buttons": buttons,
                "clientX": stick["x"],
                "clientY": stick["y"] - 40,
            },
        )

    for kind in (
        "pointerup",
        "pointercancel",
        "lostpointercapture",
        "pointerout",
        "pointermove",
    ):
        dispatch("pointerdown", target="#pad")
        check(page, z=-1)
        dispatch(kind, buttons=0)
        check(page)
    for action in ("attack", "dash", "burst", "skill"):
        dispatch("pointerdown", target="#" + action)
        check(page, **{action: True})
        check(page, attack=action == "attack")
        dispatch("pointercancel", buttons=0)
        check(page)


def interruptions(page):
    def hold():
        stick = point(page, "#pad")
        page.mouse.move(stick["x"], stick["y"])
        page.mouse.down()
        page.mouse.move(stick["x"], stick["y"] - 112)
        page.keyboard.down("j")
        check(page, z=-1, attack=True)

    def release():
        check(page)
        page.mouse.up()
        page.keyboard.up("j")
        check(page)

    # Headless Chromium can leave every tab visible. If the browser did
    # not send visibilitychange itself, exercise the same event explicitly.
    hold()
    page.evaluate("""() => {
        window.switched = false;
        document.addEventListener('visibilitychange', () => window.switched = true, {once: true});
    }""")
    other = page.context.new_page()
    other.bring_to_front()
    page.evaluate("""() => {
        if (!window.switched) document.dispatchEvent(new Event('visibilitychange'));
    }""")
    page.bring_to_front()
    other.close()
    release()

    for event in ("blur", "pagehide", "orientationchange"):
        hold()
        page.evaluate(
            """event => {
            const target = event === 'visibilitychange' ? document : window;
            target.dispatchEvent(new Event(event));
        }""",
            event,
        )
        release()

    hold()
    page.set_viewport_size({"width": 960, "height": 540})
    page.wait_for_function(
        "() => document.querySelector('#nub').style.transform === 'none'"
    )
    release()

    hold()
    page.evaluate("playing = false; padInput.reset()")
    release()
    zoom_events(page, False)
    button = point(page, "#attack")
    page.mouse.click(button["x"], button["y"])
    check(page)
    page.evaluate("playing = true")
    hold()
    page.evaluate("owner.abort()")
    release()
    zoom_events(page, False)
    page.keyboard.press("j")
    check(page)


def run(browser, phone):
    size = {"width": 390, "height": 844} if phone else {"width": 1280, "height": 720}
    context = browser.new_context(locale="ja-JP", viewport=size, is_mobile=phone, has_touch=phone)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        # This fixture mounts live controls on the title document without the
        # renderer. The real join route does not install opening() handlers;
        # isolate that unrelated title keyboard/timer logic here as well.
        page.route("**/assets/game/opening.js", lambda route: route.fulfill(
            status=200, content_type="application/javascript", body=""
        ))
        page.goto(URL)
        page.evaluate("""async () => {
            const {controls} = await import('./assets/game/input.js');
            document.querySelector('#title').hidden = true;
            document.querySelector('#play').hidden = document.querySelector('#hud').hidden = false;
            window.playing = true;
            window.owner = new AbortController();
            window.padInput = controls(owner.signal, () => playing, () => {});
            window.addEventListener('touchstart', event => {
                window.contacts = [...event.touches];
            }, {capture:true, passive:true});
        }""")
        zoom_events(page, True)
        page.evaluate(
            "playing = false; padInput.reset(); document.querySelector('#modal').showModal()"
        )
        zoom_events(page, False)
        page.evaluate(
            "document.querySelector('#modal').close(); playing = true; padInput.reset()"
        )
        zoom_events(page, True)
        if phone:
            pinch_and_tap(page)
            fingers(page)
            page.set_viewport_size({"width": 844, "height": 390})
            page.evaluate(
                "() => new Promise(resolve => requestAnimationFrame(() => resolve(true)))"
            )
            pinch_and_tap(page)
            fingers(page)
            page.evaluate("owner.abort()")
            zoom_events(page, False)
        else:
            page.keyboard.press("l")
            check(page, skill=True)
            check(page)
            for i, item in enumerate(("mend", "ward", "haste"), start=1):
                page.keyboard.down(str(i))
                assert page.evaluate("padInput.read().item") == item
                assert not page.evaluate("padInput.read().item")
                page.keyboard.up(str(i))
                page.locator("#" + item).click()
                assert page.evaluate("padInput.read().item") == item
            # Keyboard activation of the menu must not be consumed by gameplay.
            page.evaluate("""() => {
                window.keyboardMenuClicks = 0;
                document.querySelector('#pause').addEventListener('click', () => window.keyboardMenuClicks++, {once: true});
                document.querySelector('#pause').focus();
            }""")
            page.keyboard.press("Space")
            assert page.evaluate("keyboardMenuClicks") == 1
            check(page)
            page.evaluate("document.activeElement.blur()")
            page.keyboard.press("Space")
            check(page, dash=True)
            check(page)
            assert page.locator("#title").is_hidden()
            pointer(page)
            interruptions(page)
        assert not errors, errors
        print("Touch controls OK" if phone else "Pointer and lifecycle controls OK")
    finally:
        context.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
        run(browser, True)
        run(browser, False)
        browser.close()
