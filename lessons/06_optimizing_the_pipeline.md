# Optimizing the pipeline

## What will change?

We’ll run `npm ci` just once per pipeline. A new job called `install` will run in the built-in `.pre` stage, before
`code quality` and `tests`. The graph in GitLab will show all five checks depending on `install`.

## Where does the time go?

Open **Build > Pipelines** and find the [pipeline we built](05_the_first_pipeline.md). Look for `npm ci` in the
`linting` log. Now open the `unit tests` log. There it is again :)

We wrote `npm ci` once in `before_script`, but each of our five jobs runs it. By the time the unit tests start, four
other jobs have already installed the same packages.

Let’s see how much time we can save. Keep this pipeline open in one tab and open `.gitlab-ci.yml` on `feature/checks`.
If you skipped the last lesson, start with the code from `lesson_5`. You can find the finished version in `lesson_6`.

## What should we save?

It’s tempting to leave `npm ci` in `linting` and remove it from the other jobs. There’s just one problem. Each job runs
in its own container. The tests can’t see the `node_modules/` folder in the linter’s container.

Instead, we’ll give `npm ci` its own job. We’ll call it `install`. Once it finishes, each check can download a copy of
`node_modules/` and get straight to work.

That takes care of one pipeline. On the next push, `install` will run again. Most of the time, we’ve only changed a few
lines of code. The packages are still the same, so let’s save the files npm downloads too.

| What do we save?           | Where?                                                             | Who uses it?                     |
| -------------------------- | ------------------------------------------------------------------ | -------------------------------- |
| The packages npm downloads | A [_cache_](https://docs.gitlab.com/ci/caching/) for `.npm/`       | npm on the next run              |
| The `node_modules/` folder | A [_job artifact_](https://docs.gitlab.com/ci/jobs/job_artifacts/) | All five checks in this pipeline |

The difference is easy to see on the first run. The cache is empty, so npm downloads the packages. Once `install` saves
`node_modules/` as an artifact, the five checks have everything they need. On the next run, npm can use the cache to
save time.

## Install the dependencies once

Keep `workflow` and all five checks. Replace `default` and `stages` with the code below. It also adds a new job called
`install`.

```yaml
default:
  image: node:24-alpine

stages:
  - .pre
  - code quality
  - tests

install:
  stage: .pre
  script:
    - npm ci --cache .npm --prefer-offline
  cache:
    key:
      files:
        - package-lock.json
    paths:
      - .npm/
  artifacts:
    paths:
      - node_modules/
    expire_in: 1 hour
```

GitLab runs jobs in `.pre` before the stages we define. We’ve included `.pre` in the list so it’s easy to see where
`install` runs.

We also removed `before_script` from `default`. If we leave it there, every check still installs the dependencies, and
`install` does it twice :)

Let’s follow the first run. The runner starts a fresh container and runs `npm ci`. We’ve added two options to the
command.

- `--cache .npm` puts the npm cache in the project folder so the runner can save it.
- `--prefer-offline` tells npm to use the packages in the cache and download any missing ones.

The runner saves `.npm/` for the next run. GitLab uses the contents of `package-lock.json` to create a _cache key_. As
long as the file stays the same, the next pipeline can look for the cache under the same key.

The runner also uploads the folder listed in `artifacts.paths`, in our case `node_modules/`. We set `expire_in` to one
hour. By default, jobs in later stages download the artifacts from earlier stages. That’s how each check gets its own
copy.

Some packages depend on the operating system and CPU. Use the same Node.js image and CPU architecture for all six jobs.

Push the change to `feature/checks` and open the new pipeline. This time, look for `npm ci` in the `install` log. In the
`linting` log, you should see the runner download the artifact before it starts the linter.

If you see `413 Request Entity Too Large` in the `install` log, the archive may be too big. Check your project’s
[artifact size limit](https://docs.gitlab.com/ci/jobs/job_artifacts/#set-the-maximum-artifacts-size).

## Start the tests earlier

Back on the pipeline page, the unit tests still wait for all four jobs in `code quality`. That made sense when we wanted
to skip the tests if a check failed.

But say the formatting check finds a missing space. We’d like to know about a failing test in the same run so we can fix
both problems at once. The tests already have everything they need as soon as `install` finishes.

Add a `needs` block to `linting` and `unit tests`. Leave the other three checks as they are for now.

```yaml
linting:
  stage: code quality
  needs:
    - job: install
  script:
    - echo "Checking $CI_COMMIT_SHORT_SHA"
    - npm run lint:check

unit tests:
  stage: tests
  needs:
    - job: install
  script:
    - npm run test:unit
```

With [`needs`](https://docs.gitlab.com/ci/yaml/#needs), each job lists the jobs it has to wait for. By default, it
downloads artifacts only from the jobs on that list.

Push the changes and open the new pipeline. Select **Job dependencies**, then **Show dependencies**. You should see two
lines from `install`. One goes to `linting` and the other to `unit tests`.

The linter could already start right after `install`. Now the tests can start at the same time. They’re still in the
`tests` stage, but they no longer have to wait for the linter.

If one job still has to wait, check how many jobs your runner can run at once. GitLab can start both jobs _in parallel_
when there’s room for both.

This is also our second run with the same `package-lock.json`. Open the `install` log and see if the runner found the
cache. A different runner may not have access to it. In that case, npm simply downloads the packages again.

## Share the settings with `extends`

All five checks can now start right after `install`. Two of them use `needs`. The other three run in `code quality`, the
first stage after `.pre`.

It would be easier to read the file if all five jobs used the same `needs` block. We could copy it three more times, but
we’ve done enough copying for one lesson :) Let’s put it in a template.

Keep the stages and the `install` job. Replace the five checks below it with this code.

```yaml
.check:
  stage: code quality
  needs:
    - job: install

linting:
  extends: .check
  script:
    - echo "Checking $CI_COMMIT_SHORT_SHA"
    - npm run lint:check

format:
  extends: .check
  script:
    - npm run format:check

types:
  extends: .check
  script:
    - npm run types

dead code:
  extends: .check
  script:
    - npm run dead-code:check

unit tests:
  extends: .check
  stage: tests
  script:
    - npm run test:unit
```

The dot in `.check` makes it a _hidden job_. GitLab won’t run it. We use it as a template for the five checks.

Take `linting` and `unit tests` as an example. Both use [`extends`](https://docs.gitlab.com/ci/yaml/#extends) to get
their settings from `.check`. The linter keeps both `stage` and `needs`. The unit tests set their own stage, `tests`,
and keep the same `needs` block.

Here’s what the five jobs have in common. They all wait for just one job.

```text
        ┌── linting
        ├── format
install ├── types
        ├── dead code
        └── unit tests
```

## Cancel an old pipeline

All five checks can now run at the same time. On a busy branch, a new commit can arrive while those checks are still
running.

GitLab starts a second pipeline for the new commit. Now the two pipelines may have to wait for the same runners. If we
only need the latest results, we can free up those runners by canceling the first pipeline.

Open **Settings > CI/CD > General pipelines**. Make sure
[**Auto-cancel redundant pipelines**](https://docs.gitlab.com/ci/pipelines/settings/#auto-cancel-redundant-pipelines) is
on. Add `auto_cancel` to `workflow` and keep the rules from the last lesson.

```yaml
workflow:
  auto_cancel:
    on_new_commit: interruptible
  rules:
    - if: '$CI_PIPELINE_SOURCE == "push" && $CI_COMMIT_BRANCH =~ /^feature\/.+$/'
    - if: '$CI_PIPELINE_SOURCE == "push" && $CI_COMMIT_BRANCH =~ /^release\/.+$/'
    - when: never
```

Now we need to tell GitLab which jobs it can stop. Add this line to both `install` and `.check`, at the same level as
`stage`.

```yaml
interruptible: true
```

All five checks get this setting from `.check`. Together with `install`, that gives us six jobs GitLab can
[cancel](https://docs.gitlab.com/ci/yaml/#interruptible) when a new pipeline starts on the same branch.

There’s a reason we left `interruptible: true` out of `default`. We’ll soon add a deploy job. Just like our Makefile, it
will remove the old container and start a new one. If we stop the job between those two steps, the app stays offline.

Let’s try this with our checks. Push the changes to `feature/checks`. Once `install` starts, push another commit to the
same branch. An empty commit will do :)

In **Build > Pipelines**, the first run should now show **Canceled**. If it finished before the second run started,
there was nothing left to cancel.

Open **Job dependencies** in the new pipeline. This time, you should see a line from `install` to each of the five
checks.

## Conclusion

Go back to the tab we left open at the start. Compare the run times of the two pipelines. Which one was faster?

We’ve gone from five installs to one, and the tests can start earlier. We also have some extra work. The runner uploads
`node_modules/` once, and each check downloads a copy. For a large project, that can take a while.

So far, a push to `feature/checks` and a push to `release/1.0` give us the same result. In the next lesson, we’ll give
the release pipeline one more job. It’ll build a Docker image and push it to the GitLab Container Registry.
