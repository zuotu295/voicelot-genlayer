"""Run actual state transitions with a local substitute for GenVM host services."""
import json
import sys
import types
import unittest
from unittest.mock import patch


class Map(dict):
    pass


host = types.ModuleType("genlayer")
host.gl = types.SimpleNamespace(
    Contract=object,
    public=types.SimpleNamespace(view=lambda f: f, write=lambda f: f),
    message=types.SimpleNamespace(sender_address="alice"),
    vm=types.SimpleNamespace(UserError=ValueError),
)
host.Address = str
host.u256 = int
host.TreeMap = Map
sys.modules["genlayer"] = host
from contracts import main as m


class Rules(unittest.TestCase):
    def setUp(self):
        self.desk = m.VoiceLot()
        m.gl.message.sender_address = "alice"
        self.desk.list_take("First season")

    def offer(self, who, first=2, last=5, exclusive=True, channel="radio"):
        m.gl.message.sender_address = who
        with patch.object(m, "classify", return_value=[[channel], exclusive]):
            self.desk.request(1, first, last, "Placement brief")

    def book(self):
        m.gl.message.sender_address = "alice"
        self.desk.decide(1, 1, True)

    def states(self):
        return [r["state"] for r in json.loads(self.desk.lot(1))["offers"]]

    def test_pending_race_and_boundary(self):
        self.offer("bob")
        self.offer("cam", 5, 8, False)
        self.offer("dan", 6, 8)
        self.book()
        self.assertEqual(self.states(), ["BOOKED", "CONFLICT", "PENDING"])

    def test_shared_and_other_channel(self):
        self.offer("bob", exclusive=False)
        self.book()
        self.offer("cam", exclusive=False)
        self.offer("dan", channel="stream")
        self.offer("eve")
        self.assertEqual(self.states(), ["BOOKED", "PENDING", "PENDING", "CONFLICT"])

    def test_withdrawal_and_roles(self):
        self.offer("bob")
        with self.assertRaises(ValueError):
            self.desk.decide(1, 1, True)
        self.desk.decide(1, 1, False)
        with self.assertRaises(ValueError):
            self.book()
        self.assertEqual(self.states(), ["WITHDRAWN"])

    def test_invalid_input(self):
        for first, last in [(0, 2), (3, 2), (1, 53)]:
            with self.assertRaises(ValueError):
                self.offer("bob", first, last)
        with self.assertRaises(ValueError):
            self.offer("alice")

    def test_duplicate_pending(self):
        self.offer("bob")
        with self.assertRaises(ValueError):
            self.offer("bob")
