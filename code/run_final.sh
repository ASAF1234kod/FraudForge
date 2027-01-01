#!/bin/sh
# Full final pipeline: generators (10 seeds) -> XGBoost -> paired bootstrap -> demo assets. About 30 min on an M4 Pro.
set -e
cd "$(dirname "$0")/.."; export PYTHONPATH=code; PY=.venv/bin/python; S=0,1,2,3,4,5,6,7,8,9
G="CTGAN-2c-long,CTGAN-3000,WGAN-GP-long,cGAN-MBD,CTGAN,cGAN,VAE"
$PY code/ff_generators.py final "$G" $S
$PY code/ff_evaluate.py final "Real only,Copies,SMOTE,VAE,cGAN,cGAN-MBD,WGAN-GP-long,CTGAN,CTGAN-3000,CTGAN-2c-long" $S 1,5,20,100,balanced
$PY code/ff_bootstrap.py 2000
$PY code/ff_export_demo.py
echo PIPELINE FINISHED
