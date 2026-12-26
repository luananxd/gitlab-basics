# Building the application

## What will change?

We’ll add a `build` stage to the release pipeline. When we push the same commit to `feature/checks` and `release/light`,
only `release/light` will have a fourth stage with a `build image` job. Once it passes, we’ll find the image in
**Deploy > Container registry** under the commit ID.

## What happens after the checks?

Let’s say all five checks have passed and we’re ready to release Weathever. So far, we’ve opened a terminal on our
computer and run `make deploy_test`. Take a look at the [Makefile](../Makefile). Before it sends anything to the server,
it runs the checks again :)

Let’s pick up where [our pipeline](06_optimizing_the_pipeline.md) left off. We’ll build a Docker image once the checks
pass and save it in GitLab. In the next lesson, our server will download that image.

Open `.gitlab-ci.yml` on `feature/checks`. If you skipped the last lesson, start with the code from `lesson_6`. You’ll
find the finished version in `lesson_7`.

## Which branch should build the image?

We often push a few changes to a feature branch before we’re happy with the result. We want to check each change, but we
only need an image when we’re ready to try the app on the server.

We could remove `feature/` from `workflow.rules`. What would happen to our five checks?

They’d disappear too. `workflow` decides whether GitLab creates a pipeline. A job can have
[its own rules](https://docs.gitlab.com/ci/jobs/job_rules/) that decide whether GitLab adds it to that pipeline.

Keep `workflow` as it is. Add `build` at the end of `stages`.

```yaml
stages:
  - install
  - code quality
  - tests
  - build
```

Add this job at the end of the file. For now, let’s just print the branch name.

```yaml
build image:
  stage: build
  rules:
    - if: '$CI_COMMIT_BRANCH =~ /^release\/.+$/'
  needs:
    - job: linting
    - job: format
    - job: types
    - job: dead code
    - job: unit tests
  script:
    - echo "Building Weathever on $CI_COMMIT_BRANCH"
```

On `feature/checks`, the rule doesn’t match, so GitLab leaves `build image` out of the pipeline. On `release/light`,
GitLab adds the job. It can start as soon as all five checks pass.

Could we leave out `needs`? Yes. The `build` stage comes last, so GitLab would wait for all the earlier stages. But the
job would also download the `node_modules/` artifact from `install`. Our [Dockerfile](../Dockerfile) already runs
`npm ci`, so let’s skip that download.

Why list all five checks then? In the last lesson, we let `unit tests` start at the same time as the linter. If we put
only `unit tests` in `needs`, the build could start while the linter is still running.

## Where do we put the image?

In the Makefile, we saved the image to `weathever.tar`, copied it to the server and loaded it into Docker. We can skip
all three steps if the server has somewhere to download the image from.

Open **Deploy > Container registry** in your fork. A
[_container registry_](https://docs.gitlab.com/user/packages/container_registry/) is a place to store Docker images.
Ours is probably empty. Let’s give it something to store :)

On our computer, we called the image `weathever:next`. What if we build a second image while someone is still testing
the first one? Which one will we get when we ask for `next`?

Let’s give each commit its own tag. GitLab already gives us both parts of the name.

- `$CI_REGISTRY_IMAGE` is the path to our project’s images, for example `registry.gitlab.com/alex/weathever`.
- `$CI_COMMIT_SHA` is the full commit ID. We printed the short version in the `linting` job in lesson 5.

Put them together and we get `$CI_REGISTRY_IMAGE:$CI_COMMIT_SHA`. Now we can find the image for a particular commit even
after we’ve pushed more changes.

## How do we run Docker in a job?

So far, all our jobs have used `node:24-alpine`. That image has everything we need to run npm, but what happens if we
try to run `docker build`? The shell can’t even find the `docker` command.

Let’s use an image with the _Docker CLI_ instead. That gives us the command. We also need a program to receive the
request and build the image. That’s the _Docker daemon_.

On our computer, the two already work together. In GitLab, we’ll ask the runner to start a second container alongside
our job. GitLab calls it a _service_. It runs the Docker daemon. This setup is called
[_Docker-in-Docker_](https://docs.gitlab.com/ci/docker/docker_in_docker/), or _DinD_ for short.

In `build image`, add this block between `needs` and `script`. Line up `image` with `needs`.

```yaml
image: docker:29.10.2-cli
services:
  - name: docker:29.10.2-dind
    alias: docker
variables:
  DOCKER_HOST: 'tcp://docker:2376'
  DOCKER_TLS_CERTDIR: '/certs'
  DOCKER_TLS_VERIFY: '1'
  DOCKER_CERT_PATH: '/certs/client'
before_script:
  - docker info
```

Let’s follow the first command. The CLI reads `DOCKER_HOST` and connects to `docker` on port `2376`. Where did the name
`docker` come from? We gave the service that name with `alias`.

The other three variables set up _TLS_, which protects the connection between the two containers. The service creates
certificates under `/certs`. The CLI reads its own certificates from `/certs/client` and checks the daemon’s certificate
because we set `DOCKER_TLS_VERIFY` to `1`.

We’re using [GitLab’s default Linux runner](https://docs.gitlab.com/ci/runners/hosted_runners/linux/). It builds for
`linux/amd64`. If you chose a different platform in the Makefile, use a runner that matches your server. If you use your
own runner, check the
[Docker-in-Docker setup](https://docs.gitlab.com/ci/docker/docker_in_docker/#docker-in-docker-with-tls-enabled-in-the-docker-executor-recommended)
first. This setup needs a runner that can run privileged containers and share the client certificates.

## Build and push the image

There’s one file on our computer that the runner won’t have. Can you guess which one?

We put our OpenWeather API key in `.env`. That file is in [`.gitignore`](../.gitignore). Without the key, the image can
still build, but we won’t get a forecast when we search for Berlin.

Let’s give the job the same key we used in [lesson 3](03_containerizing_the_application.md).

1. In your fork, open **Settings > Repository > Branch rules**. Add a
   [branch rule](https://docs.gitlab.com/user/project/repository/branches/protected/#use-wildcard-rules) for
   `release/*`. Under **Allowed to push and merge**, select **Maintainers** so you can push release branches in your
   fork.
2. Open **Settings > CI/CD > Variables** and select
   [**Add variable**](https://docs.gitlab.com/ci/variables/#for-a-project).
3. Use `VITE_OPENWEATHER_API_KEY` as the key. Paste just the value from your local `.env`. Leave the type set to
   **Variable**, select **Protect variable** and save it.

A _protected variable_ is available to pipelines on protected branches or tags. That’s why we set up the branch rule
first. Anyone who opens the app can still see the key in the
[JavaScript that Vite builds](https://vite.dev/guide/env-and-mode#env-variables). Use a separate key for this course.

Now replace `before_script` and `script` in `build image` with the following code. Line them up with `stage`.

```yaml
before_script:
  - docker info
  - apk add --no-cache jq
  - echo "$CI_REGISTRY_PASSWORD" | docker login "$CI_REGISTRY" -u "$CI_REGISTRY_USER" --password-stdin
script:
  - test -n "$VITE_OPENWEATHER_API_KEY" || { echo "Missing OpenWeather API key"; exit 1; }
  - printf 'VITE_OPENWEATHER_API_KEY=%s\n' "$VITE_OPENWEATHER_API_KEY" > .env
  - docker buildx build --push --metadata-file image.json -t "$CI_REGISTRY_IMAGE:$CI_COMMIT_SHA" .
```

Did we forget to add the registry password in GitLab? Nope :)
[GitLab gives the job](https://docs.gitlab.com/user/packages/container_registry/build_and_push_images/) the registry
address, a username and a temporary password. `docker login` reads the password from the pipe with `--password-stdin`.

The first two lines of `script` check that we have the key and write it to `.env`. From here, our Dockerfile does the
same thing it did on our computer. It copies `.env` along with the source files and runs `npm run build`.

We’re using _Buildx_, the Docker tool behind `docker build`. You’ve already seen `-t` and the dot at the end of the
command. We’ve added two options.

- `--push` sends the image straight to the registry once the build succeeds.
- [`--metadata-file`](https://docs.docker.com/reference/cli/docker/buildx/build/#metadata-file) saves details about the
  build in a JSON file. Let’s see why we need it.

## Which image should we deploy?

Say we run the job twice for the same commit. Both builds get the same tag. But what if there’s a new version of
`node:24-alpine` between the two runs? We could end up with two different images under the same tag.

We want to deploy the exact image we tested. Docker gives the image a _digest_, a value that starts with `sha256:`. If
the image changes, so does its digest. The tag tells us which commit we built. The digest tells us which image we got.

The digest is already in `image.json`. Let’s read it with `jq`, the small tool we installed in `before_script`. Create a
folder called `.ci` in the project root and add a file called `collect-image-metadata.sh` inside it.

```sh
set -eu

IMAGE_DIGEST=$(jq -er '."containerimage.digest"' image.json)

printf 'IMAGE_DIGEST=%s\n' "$IMAGE_DIGEST" > build.env
printf 'IMAGE_TAG=%s\n' "$CI_COMMIT_SHA" >> build.env
printf 'IMAGE_REF=%s@%s\n' "$CI_REGISTRY_IMAGE" "$IMAGE_DIGEST" >> build.env

cat build.env
```

The field we need is called `containerimage.digest`. We put quotes around it because the dot is part of the name. With
`-e`, `jq` fails if the field is missing. With `-r`, it prints the value without quotes.

The first `printf` writes the digest to `build.env`. The next two use `>>` to add the tag and the full image reference
to the same file. Then `cat` prints all three lines in the job log. I’ve shortened the digest and the commit ID here.

```text
IMAGE_DIGEST=sha256:8c4a...
IMAGE_TAG=7b2f3c1a...
IMAGE_REF=registry.gitlab.com/alex/weathever@sha256:8c4a...
```

Add `sh .ci/collect-image-metadata.sh` as the last command in `script`. Then add `artifacts` at the same level as
`script`. Here’s the whole job so you can check the indentation.

```yaml
build image:
  stage: build
  rules:
    - if: '$CI_COMMIT_BRANCH =~ /^release\/.+$/'
  needs:
    - job: linting
    - job: format
    - job: types
    - job: dead code
    - job: unit tests
  image: docker:29.10.2-cli
  services:
    - name: docker:29.10.2-dind
      alias: docker
  variables:
    DOCKER_HOST: 'tcp://docker:2376'
    DOCKER_TLS_CERTDIR: '/certs'
    DOCKER_TLS_VERIFY: '1'
    DOCKER_CERT_PATH: '/certs/client'
  before_script:
    - docker info
    - apk add --no-cache jq
    - echo "$CI_REGISTRY_PASSWORD" | docker login "$CI_REGISTRY" -u "$CI_REGISTRY_USER" --password-stdin
  script:
    - test -n "$VITE_OPENWEATHER_API_KEY" || { echo "Missing OpenWeather API key"; exit 1; }
    - printf 'VITE_OPENWEATHER_API_KEY=%s\n' "$VITE_OPENWEATHER_API_KEY" > .env
    - docker buildx build --push --metadata-file image.json -t "$CI_REGISTRY_IMAGE:$CI_COMMIT_SHA" .
    - sh .ci/collect-image-metadata.sh
  artifacts:
    reports:
      dotenv: build.env
    expire_in: 14 days
```

In lesson 6, we passed a whole folder to the checks. This time, we’re passing three variables. GitLab reads `build.env`
as a [_dotenv report_](https://docs.gitlab.com/ci/variables/dotenv_variables/). Jobs that download this artifact can use
`$IMAGE_DIGEST`, `$IMAGE_TAG` and `$IMAGE_REF`. In the next lesson, both deploy jobs will run
`docker pull "$IMAGE_REF"`.

## Try both branches

Push your changes to `feature/checks`. Then create `release/light` from the same commit and push it too. Open **Build >
Pipelines** and compare the two runs.

| Branch           | What should you see?                         |
| ---------------- | -------------------------------------------- |
| `feature/checks` | `install` and the five checks                |
| `release/light`  | The same six jobs, followed by `build image` |

Open `build image`. Look for the **Server** section in the output of `docker info`. That tells us the CLI reached the
daemon. Now find the line that starts with `IMAGE_REF=` and save it. In lesson 9, we’ll use this image to try a release
without the theme switch.

Go back to **Deploy > Container registry**. Find the tag that matches `IMAGE_TAG` in the job log. Open the tag details
and compare the **manifest digest** with `IMAGE_DIGEST`. Do they match? Can you spot the same digest after `@` in
`IMAGE_REF`?

## Conclusion

Refresh the app on ports `8080` and `8081`. Both pages still look the same. In fact, we could have turned the server off
before we started this lesson and the build would still have worked :)

In the next lesson, we’ll add a button to switch between light and dark themes. We’ll let GitLab deploy it to our test
environment and decide when to send the same image to production.
