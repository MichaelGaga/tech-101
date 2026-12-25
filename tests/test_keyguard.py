from tech101.keyguard import VK_ESCAPE, VK_F4, VK_LWIN, VK_TAB, Decider


def test_windows_key_opens_the_pretend_start_menu_once():
    d = Decider()
    assert d.key(VK_LWIN, True) == (True, "")
    assert d.key(VK_LWIN, True) == (True, "")          # held down, repeating
    assert d.key(VK_LWIN, False) == (True, "start")
    assert d.key(ord("D"), True) == (False, "")        # letters work again


def test_windows_key_with_a_letter_does_nothing_real():
    d = Decider()
    d.key(VK_LWIN, True)
    assert d.key(ord("D"), True) == (True, "")
    assert d.key(ord("D"), False) == (True, "")
    assert d.key(VK_LWIN, False) == (True, "")


def test_switching_and_closing_stay_inside():
    d = Decider()
    assert d.key(VK_TAB, True, alt=True) == (True, "switch")
    assert d.key(VK_TAB, True, alt=True) == (True, "")  # a held key counts once
    assert d.key(VK_TAB, False, alt=True) == (True, "")
    assert d.key(VK_F4, True, alt=True) == (True, "close")
    assert d.key(VK_ESCAPE, True, ctrl=True) == (True, "start")


def test_ordinary_keys_and_helper_keys_are_left_alone():
    d = Decider()
    for vk in (ord("A"), VK_TAB, VK_ESCAPE, VK_F4):
        assert d.key(vk, True) == (False, "") and d.key(vk, False) == (False, "")
    assert d.key(VK_ESCAPE, True, ctrl=True, shift=True) == (False, "")   # Task Manager
    assert d.key(ord("C"), True, ctrl=True) == (False, "")                # copy


def test_a_release_we_never_saw_pressed_goes_through():
    assert Decider().key(VK_LWIN, False) == (False, "")
