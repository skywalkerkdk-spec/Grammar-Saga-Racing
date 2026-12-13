set -e
for n in {0..9}; do node --input-type=module -e "globalThis.location={search:'?course=$n'};await import('./tour.ts')" ;done
