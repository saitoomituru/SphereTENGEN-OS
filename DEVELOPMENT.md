# Sphere-DOS development surface

Surface 2, pinned Atlantis stable main commit `03ac2c1a51ae3ce68241ad6f6f2e40c263cc2e63`. Development dependency only, not target RTOS.

```sh
git submodule update --init --recursive
cd .vendor/SphereOS-Atlantis
python3 scripts/bootstrap_venv.py
.venv/bin/python -B -m atlantis_cli sphere-dos status
.venv/bin/python -B -m atlantis_cli status validate
```

Initial retrieval and dependency install require network/cache. Follow upstream quick start; workspace init is separate and opt-in. Record SHA, toolchain, exit status, logs; do not infer success from placement. No hardware required for initial synthetic/replay tests. Offline reproducibility after cache population is a test goal. No automatic submodule updates.
