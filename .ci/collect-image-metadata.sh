set -eu

IMAGE_DIGEST=$(jq -er '."containerimage.digest"' image.json)
printf 'IMAGE_REF=%s@%s\n' "$CI_REGISTRY_IMAGE" "$IMAGE_DIGEST" > build.env
cat build.env
