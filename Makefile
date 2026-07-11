.PHONY: start dev build lint typecheck clean

start dev:
	npm run dev

build:
	npm run build

lint:
	npm run lint

typecheck:
	npm run typecheck

clean:
	rm -rf .next node_modules/.cache