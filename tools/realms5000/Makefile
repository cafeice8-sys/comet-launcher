O=sc1.o sc2.o sc3.o sc4.o sc5.o sc6.o terrain.o build.o grand.o main.o
F=-O3 -march=native -ffast-math -fno-finite-math-only -fopenmp -std=c++17 -include array -w
gen: $(O)
	g++ -fopenmp $(O) -lz -o gen
%.o: %.cpp core.h build.h sculpt.h clips.h preview.h newlands.inc clips.inc
	g++ $(F) -c $< -o $@
