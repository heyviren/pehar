# Full light pass: thin the trees (once), build, bake. Run from the project folder.
B=$(cat .cache/blender.txt); run() { "$B" -b --factory-startup -P "V:/blender/$1" -- "${@:2}" 2>&1 | grep --line-buffered -E "^(BUILT|BAKE|SLIM|SHOT|DEVICE)|Error|Traceback|line [0-9]+"; }
[ "$SLIM" ] && run slim_tree.py; run hotel.py && run bake.py "${1:-2048}" "${2:-192}" "${3:-256}"
