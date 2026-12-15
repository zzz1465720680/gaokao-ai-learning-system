"""Run eight unchanged published-physics checks that do not require Git history.
The seven Git-history/full-previous-output checks are not silently bypassed or
relaxed: they are not selected. The new chemistry data test separately replays
the published physics adapter and its source/order/metadata/duplicate guards.
"""
import importlib.util, pathlib, sys, unittest
ROOT=pathlib.Path(__file__).resolve().parents[2]
path=ROOT/'tools/tests/physics-energy-orbits.py'
spec=importlib.util.spec_from_file_location('published_energy_orbits_tests',path)
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
names=[
 'test_actual_next_order_and_prerequisites',
 'test_staged_assets_have_only_selected_source_groups_and_accessible_text',
 'test_svg_derivation_is_reproducible',
 'test_energy_dissipation_and_no_double_gravity_work',
 'test_orbit_state_energy_and_same_point_escape',
 'test_binary_center_to_center_and_common_period',
 'test_specified_pull_power_and_stable_efficiency',
 'test_constant_power_positive_speed_and_asymptotic_limit',
]
result=unittest.TextTestRunner(verbosity=2).run(unittest.TestSuite(module.EnergyOrbits(name) for name in names))
print('BOUNDARY: 8 selected unchanged physics checks; not the entire original 15-test Git-history suite.')
sys.exit(0 if result.wasSuccessful() else 1)
