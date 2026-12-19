PYTHON ?= python3
ZIP ?= data/raw/olist.zip
.PHONY: all build analyze charts site test
all: build
	$(MAKE) analyze
	$(MAKE) charts site
	$(MAKE) test
build:
	$(PYTHON) src/build.py --zip "$(ZIP)"
analyze:
	$(PYTHON) src/analyze.py
charts:
	$(PYTHON) src/figures.py
site:
	$(PYTHON) src/render.py
test:
	$(PYTHON) -m unittest discover -s tests -v
	node --check dashboards/app.js
