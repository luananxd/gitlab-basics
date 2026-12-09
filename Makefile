SERVER ?= pet_projects

.PHONY: build_test build_prod
.PHONY: copy_image_test copy_image_prod
.PHONY: deploy_test deploy_prod

code_quality:
	npm run format:check
	npm run lint:check
	npm run types
	npm run test:unit
	npm run test:e2e
	npm run dead-code

build_test:
	docker build --platform linux/amd64 -t whethever:test .
	docker save -o whethever.test.tar whethever:test

build_prod:
	docker build --platform linux/amd64 -t whethever:prod .
	docker save -o whethever.prod.tar whethever:prod

copy_image_test:
	ssh -t pet_projects "mkdir -p ~/images/"
	scp whethever.test.tar pet_projects:~/images/

copy_image_prod:
	ssh -t pet_projects "mkdir -p ~/images/"
	scp whethever.prod.tar pet_projects:~/images/

start_container_test:
	ssh "$(SERVER)" 'set -e; \
    sudo docker load -i ~/images/whethever.test.tar; \
    if sudo docker container inspect testing >/dev/null 2>&1; then \
      sudo docker stop testing; \
      sudo docker rm testing; \
    fi; \
    sudo docker run -d --restart unless-stopped --name testing -p 8080:80 whethever:test'

start_container_prod:
	ssh "$(SERVER)" 'set -e; \
    sudo docker load -i ~/images/whethever.prod.tar; \
    if sudo docker container inspect production >/dev/null 2>&1; then \
      sudo docker stop production; \
      sudo docker rm production; \
    fi; \
    sudo docker run -d --restart unless-stopped --name production -p 8081:80 whethever:prod'

deploy_test:
	$(MAKE) code_quality
	$(MAKE) build_test
	$(MAKE) copy_image_test
	$(MAKE) start_container_test

deploy_prod:
	$(MAKE) code_quality
	$(MAKE) build_prod
	$(MAKE) copy_image_prod
	$(MAKE) start_container_prod
