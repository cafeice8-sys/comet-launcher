O=sc1.o sc2.o sc3.o sc4.o terrain.o build.o grand.o main.o
F=-O3 -march=native -ffast-math -fno-finite-math-only -fopenmp -std=c++17 -include array -w
gen: $(O)
	g++ -fopenmp $(O) -lz -o gen
%.o: %.cpp core.h build.h sculpt.h preview.h
	g++ $(F) -c $< -o $@
