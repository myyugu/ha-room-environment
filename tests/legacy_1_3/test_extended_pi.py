"""Exact heating-only boundaries, original PI computation and actuator bounds."""
import unittest
from test_app import ctl


class ExtendedPI(unittest.TestCase):
    def test_heating_boundaries(self):
        for mode in ["heat","cool"]:
            for output,offset in [(-1.7999,-2),(-1.8,-3),(-2.7999,-3),(-2.8,-4),
                                  (-3.7999,-4),(-3.8,-5),(-4.8,-6)]:
                with self.subTest(mode=mode,output=output):
                    row=ctl.pi(dict(kp=1,ki=0),mode,20,20-output,45,27,0,16,30)
                    expected=offset if mode=="heat" else -2
                    self.assertEqual(row["output"],output)
                    self.assertEqual(row["integral"],max(-3,output))
                    self.assertEqual(row["offset"],expected)
                    self.assertEqual(row["proposal"],27+expected)

    def test_extreme_finite_values_still_clamped(self):
        cfg=dict(kp=3,ki=1)
        cold=ctl.pi(cfg,"heat",18,40,40,24,0,18,27)
        warm=ctl.pi(cfg,"heat",28,11,40,28,0,18,27)
        self.assertEqual(cold["proposal"],18)
        self.assertEqual(warm["proposal"],27)

    def test_cabinet_return_air_is_anchor_not_previous_command(self):
        cfg=dict(kp=1,ki=.2)
        row=ctl.pi(cfg,"heat",20,23,45,26,0,16,30)
        next_row=ctl.pi(cfg,"heat",20,23,45,26,row["integral"],16,30)
        self.assertEqual(row,next_row)
        self.assertEqual(row["proposal"],22)
