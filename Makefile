.PHONY: code_quality
code_quality:
	npm run format:check
	npm run lint:check
	npm run types
	npm run test:unit
	npm run dead-code:check
	npm run build
	npm run test:e2e

SERVER ?= whethever
PLATFORM ?= linux/amd64
IMAGE = weathever:next

.PHONY: build_image
build_image: code_quality
	docker build --platform "$(PLATFORM)" -t "$(IMAGE)" .
	docker save -o weathever.tar "$(IMAGE)"

.PHONY: copy_image
copy_image: build_image
	ssh "$(SERVER)" "mkdir -p ~/images"
	scp weathever.tar "$(SERVER):~/images/"
	ssh "$(SERVER)" "docker load -i ~/images/weathever.tar"

.PHONY: deploy_test
deploy_test: copy_image
	ssh "$(SERVER)" 'set -e; \
		docker run --rm "$(IMAGE)" nginx -t; \
		if docker container inspect testing >/dev/null 2>&1; then \
			docker stop testing; \
			docker rm testing; \
		fi; \
		docker run -d --restart unless-stopped --name testing -p 8080:80 "$(IMAGE)"'

.PHONY: deploy_prod
deploy_prod:
	ssh "$(SERVER)" 'set -e; \
		image=$$(docker container inspect --format "{{.Image}}" testing); \
		docker exec testing nginx -t; \
		if docker container inspect production >/dev/null 2>&1; then \
			docker stop production; \
			docker rm production; \
		fi; \
		docker run -d --restart unless-stopped --name production -p 8081:80 "$$image"'
