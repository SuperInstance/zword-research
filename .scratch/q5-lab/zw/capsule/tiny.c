#include <stdio.h>

int add(int a, int b) { return a + b; }
int mul(int a, int b) { return a * b; }
int main(int argc, char **argv) {
  int x = add(argc, 2);
  int y = mul(x, 3);
  printf("%d\n", y);
  return y == 0 ? 1 : 0;
}
