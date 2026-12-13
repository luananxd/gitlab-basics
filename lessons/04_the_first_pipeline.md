# The first pipeline

In the previous lesson, we containerized our application and set up a single-command deployment process. We can now
check code quality, build a Docker image, and deploy our application to the server with minimal effort.

But what if we could automate things even further? Instead of running code checks manually, we can trigger them
automatically whenever we push changes to the repository. This is where GitLab CI/CD pipelines come in!

## A little theory

To understand how GitLab pipelines work, we first need to get familiar with two key concepts: _stages_ and _jobs_. A job
is an individual unit of work within a pipeline. It can be anything from linting and running unit tests to building a
Docker image. As a general rule, **keep your jobs small and fast**. Whenever possible, break larger jobs down into
smaller ones and run in parallel.

A stage is a logical grouping of related jobs within a pipeline. For example, we might have separate stages for checking
code quality, building a Docker image, and deploying the application.

We need one more thing besides jobs and stages. GitLab needs triggers to start pipeline and these triggers are defining
in _workflow_ block. GitLab check each rule in workflow and makes decision: trigger a pipeline or not. You even can
define _rules_ inside a job and decide whether or not to run.

We have some _predefined variables_ in our GitLab pipelines. You can check the full list
[here](https://docs.gitlab.com/ci/variables/predefined_variables/), but the most common are:

```sh
$CI_COMMIT_SHA                        # Last commit's SHA in current pipeline
$CI_PROJECT_DIR                       # The full path to the directory where job execute
$CI_DEFAULT_BRANCH                    # The name of the project's default branch, such as main or master

$CI_COMMIT_REF_NAME                   # The name of the branch or tag
$CI_COMMIT_BRANCH                     # The branch name of the commit
$CI_PIPELINE_SOURCE                   # Pipeline trigger: push, merge_request_event, web, api, schedule

$CI_MERGE_REQUEST_SOURCE_BRANCH_NAME  # The source branch name of the merge request
```

And the last one. GitLab uses a separated application to run jobs. It's called _GitLab Runner_. Imagine it as a "worker"
or "execution agent" responsible for actually running builds, tests, and deployment tasks. The runner uses Docker
containers for jobs execution. So, we can define the image for it, and say "Hey, use the image X for this job".

Alright, enough theory - let's configure the pipeline!

## Set up the basement

As we saw above, we need some triggers to run a pipeline. Assume, we have two types of branches: features and releases.
Other branches shouldn't trigger a pipeline. So, let's create `.gitlab-ci.yml` file and add workflow rules block into
it.

```yaml
workflow:
  rules:
    # Allow pipelines for feature/ branches
    - if: '$CI_COMMIT_BRANCH && $CI_COMMIT_BRANCH =~ /^feature\/.+$/'

    # Allow pipelines for release/ branches
    - if: '$CI_COMMIT_BRANCH && $CI_COMMIT_BRANCH =~ /^release\/.+$/'

    # Skip other branch types
    - when: never
```

As you can see, we allow pipelines only for feature (`feature/JIRA-1234`) or release (`release/JIRA-4321`) branches. We
used built-in GitLab variables to get branch name and filter them via regexp. We added `when: never` to skip pipelines
for other branch types.

There is one small problem. If we create merge request and push new changes, we'll see two pipelines for the same
branch. It happens because we trigger two events: push and merge_request_event. Let's update our rules:

```yaml
workflow:
  rules:
    # Disable merge request pipelines
    - if: '$CI_PIPELINE_SOURCE == "merge_request_event"'
      when: never

    # Allow pipelines for feature/ branches
    - if: '$CI_PIPELINE_SOURCE == "push" && $CI_COMMIT_BRANCH && $CI_COMMIT_BRANCH =~ /^feature\/.+$/'

    # Allow pipelines for release/ branches
    - if: '$CI_PIPELINE_SOURCE == "push" && $CI_COMMIT_BRANCH && $CI_COMMIT_BRANCH =~ /^release\/.+$/'

    # Skip other branch types
    - when: never
```

We can fill every job with default values by defining them in a `default` block. Our project uses Node.js for testing,
linting and build, so we can set it as default image.

```yaml
default:
  image: 'node:24-alpine'
```

Then define the stages of our pipeline (we'll add more stages later):

```yaml
stages:
  - .pre
  - code quality
  - tests
```

And the last preference. We would like to stop a job if it hasn't finished yet and we have pushed new changes. Add this
key to allow GitLab to interrupt marked jobs when it receives new changes:

```yaml
workflow:
  auto_cancel:
    on_new_commit: interruptible
```

## Add code quality checks

We can create the first job now. Let's move code quality checks into `.gitlab-ci.yml`:

```yaml
linting:
  stage: code quality
  script:
    - npm install
    - npm run lint:check

format:
  stage: code quality
  script:
    - npm install
    - npm run format:check

types:
  stage: code quality
  script:
    - npm install
    - npm run types

dead code:
  stage: code quality
  script:
    - npm install
    - npm run dead-code:check
```

It looks quite easy, doesn't it? But why do we install npm dependencies in every job? Remember that the GitLab runner
executes each job in the separate context - it's the same as running it on a different computer. So we need to install
Node modules on each computer. Can we fix this? Of course - let's use artifacts!

## Optimize dependencies

We'll add the special "hidden" job `.npm-cache` and job for installing Node modules:

```yaml
variables:
  NPM_CONFIG_CACHE: '$CI_PROJECT_DIR/.npm'

.npm-cache:
  cache:
    key:
      files:
        - package-lock.json
    paths:
      - .npm
    policy: pull

install:
  stage: .pre
  extends: .npm-cache
  cache:
    policy: pull-push
  artifacts:
    when: on_success
    expire_in: 1 hour
    paths:
      - node_modules
  script:
    - npm ci --prefer-offline
```

What's happening here? At first, we defined the path for npm cache. The GitLab runner can't read and write files beyond
project directory, so we need to save the cache there.

Then we added special "hidden" job `.npm-cache`. It defines some rules for working with the dependencies cache. We use
the `package-lock.json` file as a key to update the cache if it changes. As we said, npm saves its cache into
`$CI_PROJECT_DIR/.npm`, so we added the same path to the cache block. Finally, we allow the job to only read from the
cache.

The job `install` extends our `.npm-cache` but rewrites cache policy to `pull-push`, because it must install
`node_modules` and update local packages.

Then we create _artifact_ - the files we can get in one job and pass to another one. In our case, if the job is
succeeded, it creates the artifact for `node_modules` and stores it only for 1 hour.

But what is the difference between cache and artifacts? Why can't we use packages from the cache? Look at the table
below:

| Criteria   | Cache                                   | Artifacts                                       |
| ---------- | --------------------------------------- | ----------------------------------------------- |
| Goal       | Create reusable files between pipelines | Pass the file between jobs in the same pipeline |
| Who stores | The GitLab Runner or S3 storage         | GitLab Server                                   |
| Lifetime   | Infinite by default                     | 30 days by default                              |
| Pinned to  | Special key. Changes with it            | Specific pipeline or commit                     |
| Examples   | `.npm`, `vendor/bundle`                 | `node_modules`, `dist`, test reports            |

The cache allows us to install dependencies fast, but artifacts — to share specific files among different jobs. So,
let's use them to improve the code checks:

```yaml
linting:
  stage: code quality
  needs:
    - job: install
  script:
    - npm run lint:check

format:
  stage: code quality
  needs:
    - job: install
  script:
    - npm run format:check

types:
  stage: code quality
  needs:
    - job: install
  script:
    - npm run types

dead code:
  stage: code quality
  needs:
    - job: install
  script:
    - npm run dead-code:check
```

We use the `needs` block to provide artifacts from the `install` job. This block also allows us to create a job queue,
so `linting`, `format`, `types`, and `dead code` will wait for the `install` job. By default, a job with `needs`
downloads only the artifacts of the jobs **explicitly listed** there — not all artifacts from previous stages. Since
`needs:artifacts` defaults to `true`, the `node_modules` from `install` are pulled automatically, with no extra
configuration.

So, let's add some jobs for tests and finally get this file:

```yaml
workflow:
  auto_cancel:
    on_new_commit: interruptible
  rules:
    # Disable merge request pipelines
    - if: '$CI_PIPELINE_SOURCE == "merge_request_event"'
      when: never

    # Allow pipelines for feature/ branches
    - if: '$CI_PIPELINE_SOURCE == "push" && $CI_COMMIT_BRANCH && $CI_COMMIT_BRANCH =~ /^feature\/.+$/'

    # Allow pipelines for release/ branches
    - if: '$CI_PIPELINE_SOURCE == "push" && $CI_COMMIT_BRANCH && $CI_COMMIT_BRANCH =~ /^release\/.+$/'

    # Skip other branch types
    - when: never

default:
  image: 'node:24-alpine'

variables:
  NPM_CONFIG_CACHE: '$CI_PROJECT_DIR/.npm'

stages:
  - .pre
  - code quality
  - tests

.npm-cache:
  cache:
    key:
      files:
        - package-lock.json
    paths:
      - .npm
    policy: pull

install:
  stage: .pre
  extends: .npm-cache
  cache:
    policy: pull-push
  artifacts:
    when: on_success
    expire_in: 1 hour
    paths:
      - node_modules
  script:
    - npm ci --prefer-offline

linting:
  stage: code quality
  needs:
    - job: install
  script:
    - npm run lint:check

format:
  stage: code quality
  needs:
    - job: install
  script:
    - npm run format:check

types:
  stage: code quality
  needs:
    - job: install
  script:
    - npm run types

dead code:
  stage: code quality
  needs:
    - job: install
  script:
    - npm run dead-code:check

unit tests:
  stage: tests
  needs:
    - job: install
  script:
    - npm run test:unit

e2e tests:
  stage: tests
  needs:
    - job: install
  image: mcr.microsoft.com/playwright:v1.65.1-noble
  script:
    - npm run test:e2e
```

## Conclusion

In this lesson, we set up the foundation of our GitLab CI/CD pipeline: workflow rules to control when pipelines run,
code quality checks, and optimized dependency installation using cache and artifacts. The pipeline now validates every
push to `feature/` and `release/` branches automatically.

![Our GitLab pipeline](../assets//04_the_first_pipeline/working_pipeline.png)

In the next lesson, we'll build a Docker image from the validated code and deploy it to the server, completing the
delivery workflow.
