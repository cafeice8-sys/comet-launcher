g++ -O3 -march=native -ffast-math -fopenmp -std=c++17 -include array main.cpp terrain.cpp build.cpp grand.cpp -lz -o gen 2>&1 | grep -E "error|undefined" | head -20
