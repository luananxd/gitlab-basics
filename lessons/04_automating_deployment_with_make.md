# Deploy with a Makefile

## What will change?

We’ll change Weathever’s primary color from purple to green. Keep test (`8080`) and production (`8081`) open in two
tabs. After `make deploy_test`, only the header in test should turn green. After `make deploy_prod`, both headers should
be green.

Open [`tokens.css`](../src/assets/styles/tokens.css) on `lesson_4`. You’ll find these three colors from the
[Green and Deep Orange palette](https://www.materialpalette.com/green/deep-orange) in `:root`.

```css
--color-primary-100: #4caf50;
--color-primary-dark-100: #388e3c;
--color-accent-100: #ff5722;
```

Three lines of CSS. How many commands did we run to [deploy the last change](03_containerizing_the_application.md)? We
had to run the checks, build the image, save it to a file, copy it to the server and start a new container. Let’s put
those commands in a Makefile.

## Our first target

First, let’s check if you have GNU Make. Run `make --version` on Linux or `gmake --version` on macOS. If the command is
missing, install Make with the command for your system.

| System           | Command                                    |
| ---------------- | ------------------------------------------ |
| Ubuntu or Debian | `sudo apt update && sudo apt install make` |
| Fedora           | `sudo dnf install make`                    |
| Arch Linux       | `sudo pacman -S make`                      |
| macOS            | `brew install make`                        |

Why `gmake` on macOS? That’s the name [Homebrew](https://formulae.brew.sh/formula/make) gives GNU Make. To use `make` in
this terminal just like in the examples below, run these two lines.

```sh
export PATH="$(brew --prefix make)/libexec/gnubin:$PATH"
make --version
```

Make reads a file called `Makefile`. We can put a few commands in it, give them a name and run them together. Open the
[Makefile](../Makefile) in the project root. The full file is already there. Let’s go through it one part at a time.

```make
.PHONY: code_quality
code_quality:
	npm run format:check
	npm run lint:check
	npm run types
	npm run test:unit
	npm run dead-code:check
	npm run build
	npm run test:e2e
```

Look familiar? These are the [checks from lesson 2](02_manual_deploy.md#check-the-code). We still build the app before
we run the end-to-end tests because Playwright needs the files in `dist/`.

`code_quality` is a _target_. The commands below it are the _recipe_. Start each command with a **Tab**. If Make says
`missing separator`, check if your editor used spaces instead.

And what’s `.PHONY`? Make can also build files. If we had a file called `code_quality`, Make could skip our checks.
`.PHONY` tells Make that `code_quality` is a task we want to run every time.

Let’s try it. Make sure you’ve [set up the app](../README.md) first.

```sh
make code_quality
```

If a check fails, Make stops and shows us the command that failed. Fix the problem and try again.

## Build the image

I don’t want to type the server name and the platform every time. Let’s save them in _variables_.

```make
SERVER ?= whethever
PLATFORM ?= linux/amd64
IMAGE = weathever:next

.PHONY: build_image
build_image: code_quality
	docker build --platform "$(PLATFORM)" -t "$(IMAGE)" .
	docker save -o weathever.tar "$(IMAGE)"
```

`SERVER` is our SSH alias. `PLATFORM` tells Docker which CPU to build for. `IMAGE` is the name and tag of the image
we’ll send to the server. We use `$(IMAGE)` to read its value.

Why the question mark in `?=`? It sets a default value. If your server uses ARM, you can pass `PLATFORM=linux/arm64`
when you run Make. You can also use your own SSH alias.

We can also change the image tag for one build without editing the Makefile.

```sh
make build_image IMAGE=weathever:42
```

Now look at `build_image: code_quality`. Make runs `code_quality` before it builds the image. We call `code_quality` a
_prerequisite_ of `build_image`. If a test fails, Make stops here.

Wait a second. Didn’t we just build the app? Yes, we built it on our computer for Playwright. Docker builds it again
inside the image. We’ll use that one image for both test and production.

## Copy the image to the server

```make
.PHONY: copy_image
copy_image: build_image
	ssh "$(SERVER)" "mkdir -p ~/images"
	scp weathever.tar "$(SERVER):~/images/"
	ssh "$(SERVER)" "docker load -i ~/images/weathever.tar"
```

We’ve seen these commands before. The first one creates the folder on the server. The second copies the archive. The
last one loads the image into Docker on the server.

Notice that `copy_image` needs `build_image`, and `build_image` needs `code_quality`. So what will Make do if we ask it
to run only `copy_image`?

```sh
make -n copy_image
```

The `-n` flag lets us see the commands without running them. You should see the checks first, then the build and finally
the commands that send the image to the server. We haven’t copied anything yet :)

## Deploy to test

In the last lesson we started a container called `testing`. What happens if we try to start another one with the same
name? Docker will tell us that the name is already in use.

We need to stop the old container and remove it. But before we do that, let’s check the new Nginx config.

```make
.PHONY: deploy_test
deploy_test: copy_image
	ssh "$(SERVER)" 'set -e; \
		docker run --rm "$(IMAGE)" nginx -t; \
		if docker container inspect testing >/dev/null 2>&1; then \
			docker stop testing; \
			docker rm testing; \
		fi; \
		docker run -d --restart unless-stopped --name testing -p 8080:80 "$(IMAGE)"'
```

It’s a bit longer than the other targets. Let’s read it one step at a time.

- `ssh` runs the commands inside the single quotes **on the server**. The backslashes let us write them on several
  lines.
- `set -e` tells the remote shell to stop if a command fails. Without it, the shell could keep going after a failed
  Nginx check.
- `docker run --rm ... nginx -t` checks the config in a temporary container. If the check fails, the old app stays up.
- `if docker container inspect testing` checks if the container exists. We only need a yes or no, so `>/dev/null 2>&1`
  hides the output. If the container exists, we stop it and remove it.
- The last command starts the new container on port `8080`. The app will be offline for a moment while we replace it.

All right, let’s see the full list of commands. Run this **on your computer**.

```sh
make -n deploy_test
```

Check the server name and the platform. Let’s say my SSH alias is `my_server` and I have an ARM server. I can change
both settings for one run.

```sh
make -n deploy_test SERVER=my_server PLATFORM=linux/arm64
```

Ready? Remove `-n` and keep any settings you changed. I’ll use the defaults.

```sh
make deploy_test
```

Refresh `http://<YOUR_SERVER_IP>:8080` and `http://<YOUR_SERVER_IP>:8081`. Which header is green? Production should
still be purple. Search for Berlin in test and look at the chart. The temperature line should be orange.

If something went wrong, run `ssh whethever "docker logs testing"` with your SSH alias. Fix the problem and run
`make deploy_test` again.

## Deploy the same image to production

Let’s say I fix a typo while you’re testing the app. If I build the image again, which version will go to production?
Mine. And you haven’t tested it yet :)

That’s why `deploy_prod` has no `build_image` or `deploy_test` prerequisite. We’ll ask Docker which image the `testing`
container uses.

```make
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
```

The first line after `set -e` gets the _image ID_ from `testing`. A tag like `weathever:next` can point to a new image
after another build. The ID tells us exactly which image the container uses.

Why two dollar signs? Make reads the command first. It turns `$$` into `$`. The shell on the server then saves the ID in
a variable called `image` and uses `$image` in the last command.

`docker exec testing nginx -t` checks the config inside the running test container. If the container is missing or
stopped, Make stops before it touches production. Just like in test, the app will be offline for a moment while we
replace the production container.

Make sure nobody has deployed a new version to test since you checked it. Then run this **on your computer**. If you
used `SERVER=my_server` for test, use it here too.

```sh
make deploy_prod
```

Refresh `http://<YOUR_SERVER_IP>:8081`. Do you see the green header in both tabs now? Want to check that both containers
use the same image? Run this command with your SSH alias.

```sh
ssh whethever 'docker container inspect --format "{{.Image}}" testing production'
```

You should see the same ID twice.

## Conclusion

We started with a long list of commands. Now we only need two. One deploys the app to test. The other deploys the same
image to production when we’re ready.

But what if I push my changes and forget to run the checks? Make won’t do anything until someone runs it. In the next
lesson, we’ll ask GitLab to run the checks for us.
