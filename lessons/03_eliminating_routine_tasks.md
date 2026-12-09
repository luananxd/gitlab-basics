# Eliminating routine tasks

## Issues of the first approach

We deployed the application but our approach has some issues. Firstly, we have to know each commands, their arguments
and the order. One mistake and your application can fall down.

Secondly, we can't guarantee each developer will run linter, type checks and test before deployment. So, our code could
become dirty, especially if it comes through a lot of people.

Thirdly, `scp` doesn't delete files which we deleted from repository. It means after some iterations we'll get the
different content in the repository and on the server.

At this point we come to Makefile and Docker.

## Write Dockerfile

Docker lets you bundle your application with everything it needs to run into a reusable package (**an image**). You can
use that package to start an isolated instance of your application (**a container**) with the same settings in any
environment that supports Docker.

Let's start writing our first `Dockerfile`! Docker has _essential_ images (it's not official terminology, only mine) you
can use as a basement for your own images. We need Node.js to build our Vue app, so we'll start with a Node.js image.
Create a file named `Dockerfile` in the project root and add these lines:

```docker
FROM node:24-alpine
WORKDIR /usr/src/app
```

`FROM` selects our base image. Here, `node:24-alpine` gives us Node.js 24 on Alpine Linux, a lightweight Linux distro. A
smaller base image can reduce download time when it isn't already cached.

`WORKDIR` sets /usr/src/app as the working directory. Each followed instruction will be executed in this folder. Let's
copy the application code and install dependencies. Add these lines:

```docker
COPY package.json .
COPY package-lock.json .
RUN npm ci
```

First, we copy `package.json` and `package-lock.json` into the working directory (`/usr/src/app`). Then we run `npm ci`
to install the exact versions recorded in `package-lock.json` without changing the lockfile. Now add this code:

```docker
COPY . .
RUN npm run build
CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0"]
```

Don't forget to add a `.dockerignore` file. It tells Docker which files and directories to exclude from the build
context. For example, add `node_modules` so that `COPY . .` skips your local dependencies.

Once you've [installed Docker](https://docs.docker.com/get-docker/desktop/), run these commands from the project root to
build the image and start a container locally:

```sh
docker build -t whethever:prod .
docker run -d --rm -p 8081:4173 --name production whethever:prod
```

Open [localhost:8081](http://localhost:8081) to preview the production build. For more commands, see the
[Docker CLI cheat sheet](https://www.docker.com/resources/cli-cheat-sheet/).

We use Vite preview, to serve the build output, but is has some disadvantages:

1. Vite Preview requires Vite, Node.js and their dependencies. But our application doesn't need these file, only HTML,
   CSS, JavaScript and static files.
2. Nginx gives us more control over how files are served and cached. For example, we can set different cache rules for
   index.html and for JavaScript and CSS files with hashes in their names.

Let's improve our image and add multi-stage image. Copy this code to your `Dockerfile`:

```docker
FROM node:24-alpine AS build
WORKDIR /usr/src/app

COPY package.json .
COPY package-lock.json .
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.30.5-alpine AS static

COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=build /usr/src/app/dist /usr/share/nginx/html
```

It's quite similar to the previous version. This `Dockerfile` uses two stages. In the first stage, Vite runs on Node.js
and builds the app. In the second stage, we copy the files from dist into the Nginx image. When the container starts,
Nginx serves those files.

We now have a Docker image that contains the built app, Nginx, and its configuration. We can build the image once, check
it locally, and run that same image on the server. For the next release, we can deploy a new image instead of copying
files from dist over SSH, and Docker starts Nginx with the configuration we packaged with the app.

## Replace Nginx with Docker

Let's move the application to the Docker container. Firstly, install Docker on your server (follow
[this guide](https://docs.docker.com/engine/install/)). You only need to install Docker once on the server. We’ll use
sudo to run Docker commands there.

On your computer build both images and send them to the server. Replace YOUR_ALIAS with the SSH alias from the previous
lesson.

```sh
docker build -t whethever:test .
docker build -t whethever:prod .

docker save -o whethever.tar whethever:test whethever:prod
ssh pet_projects "mkdir -p ~/images/"
scp whethever.tar YOUR_ALIAS:~/images/
```

On the server, load the images and stop the old Nginx service. This frees up ports 8080 and 8081 for the containers.

```sh
sudo docker load -i ~/images/whethever.tar
sudo systemctl disable --now nginx

sudo docker run -d --restart unless-stopped --name testing -p 8080:80 whethever:test
sudo docker run -d --restart unless-stopped --name production -p 8081:80 whethever:prod
```

Open the app on port 8080 for test and 8081 for production. Once both environments work, you can remove the old Nginx
package:

```sh
# Ubuntu, Debian
sudo apt remove nginx nginx-common

# Fedora
sudo dnf remove nginx

# Arch Linux
sudo pacman -R nginx
```

## Deploy in one command with Makefile

Ok, we packed our app into the image. But we have to remember all commands and their order yet. We want to run only one
command and deliver the app to the server. Let's do it!

First, make sure `make` is installed. It lets us group commands in a file called `Makefile` and run each group by name.

```sh
# Ubuntu, Debian
sudo apt update
sudo apt install make

# Fedora
sudo dnf install make

# Arch Linux
sudo pacman -S make

# macOS
brew install make
```

Then we add a `build_prod` and `build_test` target so we can build and tag our Docker image with `make build_prod`
without typing out the full `docker build` command each time.

```make
# Remove --platform linux/amd64 if your server has an ARM CPU

build_test:
	docker build --platform linux/amd64 -t whethever:test .
	docker save -o whethever.test.tar whethever:test

build_prod:
	docker build --platform linux/amd64 -t whethever:prod .
	docker save -o whethever.prod.tar whethever:prod
```

It looks pretty fine. Now we add commands for sending built images to the server and starting Docker container with
them. We don't have to remember IP and username, these commands will do everything for us :)

```make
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
```

So, now we can assemble the final deploy command. Notice, we use `$(MAKE)` to run each task step-by-step. If we use just
`make`, they will run in parallel, and an error in `build_prod` won't disrupt `start_container_prod`.

```make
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
```

## Conclusion

Today we have eliminated all routine around deployment. We've ensured the stable environment for our application,
divided all process into several commands, and ran two stands: testing and production. However it could be made more
convenient. You'll find out how in the next lesson.
