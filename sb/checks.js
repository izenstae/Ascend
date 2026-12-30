/* ============================================================
   SMALL QUESTIONS on what a lesson says, one idea each, for MATH 250,
   STAT 455, Quant and Series 63. They sit under the lesson as "Check
   yourself" and come back in reviews ("Rules: ..."), in place of
   reciting the rule. Swedish has its own in sb/sv_steps.js.
   # lesson id
   question :: right answer :: wrong :: wrong >> why
   At least three to a lesson. test/sb_checks.test.js reads them all.
   ============================================================ */
var CHECKS = (function (text) {
  var out = {}, at = null;
  text.split("\n").forEach(function (l) {
    l = l.trim(); if (!l) return;
    if (l.charAt(0) === "#") { at = out[l.slice(1).trim()] = []; return; }
    var w = l.split(">>"), p = w[0].split("::").map(function (x) { return x.trim(); });
    at.push([p[0], p[1], p.slice(2), (w[1] || "").trim()]);
  });
  return out;
})(String.raw`
# la_sets
To show \(A \subseteq B\), how do you begin? :: Let \(x \in A\) :: Let \(x \in B\) :: Suppose \(A = B\) >> Take any element of A and show that it lies in B.
You have shown \(A \subseteq B\). What is left for \(A = B\)? :: \(B \subseteq A\) :: \(A \cap B = \emptyset\) :: Nothing >> Two sets are equal when each contains the other.
Which is true of \(\{1, 2\}\) and \(\{1, 2, 3\}\)? :: The first is a subset of the second :: The second is a subset of the first :: Neither >> 1 and 2 are both in the second set, but 3 is not in the first.
# la_vectors
Which is a linear combination of \(u\) and \(v\)? :: \(3u - 2v\) :: \(u + v + (1, 1)\) :: \(u\) times \(v\) >> Only scalars times the vectors, added up.
Is \(0\) a linear combination of \(u\) and \(v\)? :: Yes, always :: Only if \(u = v\) :: Never >> Take both scalars to be 0.
What is \(2(1, 0) + 3(0, 1)\)? :: \((2, 3)\) :: \((3, 2)\) :: \((5, 5)\) >> Scale each vector, then add slot by slot.
# la_systems
Which solution does every homogeneous system have? :: The zero solution :: A nonzero solution :: None >> Setting every unknown to 0 makes every left side 0.
A homogeneous system has 3 equations and 5 unknowns. What must it have? :: A nonzero solution :: Only the zero solution :: No solution >> With more unknowns than equations some unknown is free.
A row reduces to \(0 = 1\). What does that say about the system? :: It has no solution :: It has one solution :: It has infinitely many >> No choice of the unknowns makes 0 equal 1.
# la_proof
To prove “if P then Q”, what do you suppose? :: P :: Q :: Not P >> Suppose P and work to Q.
How do you disprove “every x has this property”? :: Give one x without it :: Give one x with it :: Check many x >> One counterexample is enough.
How do you prove there is only one such thing? :: Take two and show they are equal :: Find one :: Find a counterexample >> If any two of them agree, there is only one.
# la_functions
\(f(x) = f(y)\) always implies \(x = y\). What is \(f\)? :: Injective :: Surjective :: Constant >> Different inputs never share an output.
Every \(y\) in the codomain is \(f(x)\) for some \(x\). What is \(f\)? :: Surjective :: Injective :: Linear >> Nothing in the codomain is missed.
On \(\mathbb{R}\), is \(f(x) = x^2\) injective? :: No, \(f(2) = f(-2)\) :: Yes >> Two inputs share the output 4.
# la_complex
What is \(i^2\)? :: \(-1\) :: \(1\) :: \(i\) >> That is what defines i.
What is the conjugate of \(3 + 2i\)? :: \(3 - 2i\) :: \(-3 + 2i\) :: \(-3 - 2i\) >> Only the sign of the imaginary part changes.
What is \(z\overline{z}\) for \(z = 3 + 4i\)? :: \(25\) :: \(7\) :: \(-7\) >> It is \(3^2 + 4^2\), always real and never negative.
# la_vs
Which must every vector space contain? :: A zero vector :: The number 1 :: A basis of length 2 >> The additive identity is one of the requirements.
What must \(1v\) equal? :: \(v\) :: \(1\) :: \(0\) >> The multiplicative identity is one of the axioms.
Can polynomials be the vectors of a vector space? :: Yes, they can be added and scaled :: No, vectors are lists of numbers >> Anything with an addition and a scalar multiplication that obey the rules will do.
# la_sub
Which three things make a subset a subspace? :: Contains 0, closed under addition and under scalars :: Finite, nonempty, closed under addition :: Contains 0, 1 and \(-1\) >> Those three are enough: the other axioms come from V.
Is the line \(y = x + 1\) a subspace of \(\mathbb{R}^2\)? :: No, it misses 0 :: Yes, it is a line >> (0, 0) is not on it.
Is \(\{(x, y) : x \ge 0\}\) a subspace of \(\mathbb{R}^2\)? :: No, multiplying by \(-1\) leaves it :: Yes, it contains 0 >> It contains 0 and is closed under addition, but not under scalars.
# la_sum
What is in \(U + W\)? :: Every \(u + w\) with \(u \in U\), \(w \in W\) :: Only vectors in U or in W :: Only vectors in both >> The union is usually smaller, and usually not a subspace.
\(U\) and \(W\) are two different lines through 0 in \(\mathbb{R}^2\). What is \(U + W\)? :: All of \(\mathbb{R}^2\) :: The two lines :: \(\{0\}\) >> Sums of vectors from the two lines fill the plane.
Which subspace is \(U + W\)? :: The smallest one containing both :: The largest one inside both >> The largest one inside both is the intersection.
# la_direct
For two subspaces, when is \(U + W\) direct? :: \(U \cap W = \{0\}\) :: \(U \cap W = \emptyset\) :: \(U = W\) >> The intersection always holds 0, so it can never be empty.
In a direct sum, how many ways can a vector be split into pieces? :: Exactly one :: At least two :: Infinitely many >> That uniqueness is the definition.
In \(\mathbb{R}^3\), is the sum of the \(xy\)-plane and the \(yz\)-plane direct? :: No, they share the y-axis :: Yes, they are different planes >> The intersection is bigger than {0}.
# la_span
What is the span of a list? :: All its linear combinations :: The vectors in the list :: The number of vectors >> The list is finite; its span usually is not.
What is \(\operatorname{span}((1, 0), (2, 0))\) in \(\mathbb{R}^2\)? :: The x-axis :: All of \(\mathbb{R}^2\) :: Two points >> The second vector is a multiple of the first and adds nothing.
A list spans \(V\). What does that say? :: Every vector of V is a combination of it :: It is independent :: It has \(\dim V\) vectors >> A spanning list may be longer than the dimension.
# la_indep
What must \(a_1v_1 + \cdots + a_mv_m = 0\) force if the list is independent? :: Every \(a_k = 0\) :: Every \(v_k = 0\) :: Some \(a_k = 0\) >> The only way to reach 0 is the trivial way.
Is a list that contains the vector \(0\) independent? :: Never :: Always :: Only if it is long >> Put 1 on the zero vector and 0 on the rest.
Is \((1, 2), (2, 4)\) independent? :: No, the second is twice the first :: Yes, they are different >> 2(1, 2) − (2, 4) = 0.
# la_basis
A basis is a list that spans and is also what? :: Linearly independent :: Orthogonal :: As long as possible inside the span of one vector >> Both together, nothing more.
In how many ways is a vector a combination of a given basis? :: Exactly one :: At least one :: At most one >> Spanning gives at least one, independence at most one.
How many bases does \(\mathbb{R}^2\) have? :: Infinitely many :: One :: Two >> Any two vectors that are not multiples of each other are a basis.
# la_dim
What is \(\dim V\)? :: The length of any basis :: The number of vectors in V :: The length of any spanning list >> Every basis has the same length.
Three independent vectors in a space of dimension 3. What are they? :: A basis :: Not enough to say >> With the right length, independent is enough.
\(\dim U = 3\), \(\dim W = 4\), \(\dim(U \cap W) = 2\). What is \(\dim(U + W)\)? :: \(5\) :: \(7\) :: \(9\) >> 3 + 4 − 2: the overlap was counted twice.
# la_maps
Where does a linear map send \(0\)? :: To \(0\) :: Anywhere :: To a basis vector >> T0 = T(0 · v) = 0 · Tv = 0.
Which is linear on \(\mathbb{R}\)? :: \(x \mapsto 3x\) :: \(x \mapsto 3x + 1\) :: \(x \mapsto x^2\) >> The other two fail additivity.
What is enough to know a linear map completely? :: Its values on a basis :: Its value at 0 :: Its value on one vector >> And those values may be chosen freely.
# la_null
Where does \(\operatorname{null} T\) live, for \(T : V \to W\)? :: In V :: In W >> It is the inputs sent to 0. The range lives in W.
\(\operatorname{null} T = \{0\}\). What does that say? :: T is injective :: T is surjective :: T is 0 >> Only 0 goes to 0, so no two inputs share an output.
\(\operatorname{range} T = W\). What does that say? :: T is surjective :: T is injective >> Everything in W is hit.
# la_ftlm
\(T : \mathbb{R}^5 \to \mathbb{R}^3\) is surjective. What is \(\dim \operatorname{null} T\)? :: \(2\) :: \(3\) :: \(0\) >> 5 = nullity + 3.
Which dimension do nullity and rank add up to? :: That of the domain :: That of the codomain >> dim V = dim null T + dim range T.
Can a linear map \(\mathbb{R}^4 \to \mathbb{R}^3\) be injective? :: No :: Yes >> The range has dimension at most 3, so the null space has at least 1.
# la_matrix
What is in column \(k\) of \(\mathcal M(T)\)? :: The coordinates of \(Tv_k\) :: The coordinates of \(v_k\) :: \(T w_k\) >> Each column is the image of one basis vector of the domain.
\(T : \mathbb{R}^2 \to \mathbb{R}^3\). What size is its matrix? :: 3 by 2 :: 2 by 3 :: 3 by 3 >> One column for each domain basis vector, one row for each in the codomain.
\(T(1,0) = (4, 5)\) in the standard basis. Where do 4 and 5 go? :: The first column :: The first row >> The image of the first basis vector is column 1.
# la_matmul
For which product does \(\mathcal M(S)\mathcal M(T)\) stand? :: \(ST\): first T, then S :: \(TS\): first S, then T >> The map on the right acts first.
How do you get entry \((j, k)\) of \(AB\)? :: Row j of A with column k of B :: Column j of A with row k of B :: \(A_{j,k}B_{j,k}\) >> Multiply slot by slot and add.
A matrix has column rank 2. What is its row rank? :: \(2\) :: Not enough to say >> They are always equal.
# la_inv
When is a linear map invertible? :: Injective and surjective :: Injective only :: Never 0 >> Both, in general.
\(\dim V = \dim W\) is finite and \(T\) is injective. Is it invertible? :: Yes :: Not enough to say >> With equal finite dimensions, one of the two gives the other.
Can a map \(\mathbb{R}^2 \to \mathbb{R}^3\) be invertible? :: No, it cannot be surjective :: Yes, if it is injective >> The range has dimension at most 2.
# la_iso
When are two finite-dimensional spaces (over the same field) isomorphic? :: When their dimensions are equal :: When they are the same set :: Always >> Dimension is all that matters.
\(\dim V = 2\), \(\dim W = 3\). What is \(\dim \mathcal L(V, W)\)? :: \(6\) :: \(5\) :: \(9\) >> As many as the entries of a 3 by 2 matrix.
Which is isomorphic to the polynomials of degree at most 3, with real coefficients? :: \(\mathbb{R}^4\) :: \(\mathbb{R}^3\) >> The basis 1, x, x², x³ has four elements.
# la_quot
When is \(v + U = w + U\)? :: When \(v - w \in U\) :: Only when \(v = w\) :: When \(v + w \in U\) >> The two translates are the same when the difference lies in U.
\(\dim V = 5\), \(\dim U = 2\). What is \(\dim V/U\)? :: \(3\) :: \(7\) :: \(10\) >> 5 − 2.
\(\dim V = 2\), \(\dim W = 3\). What is \(\dim(V \times W)\)? :: \(5\) :: \(6\) >> Products add dimensions; it is L(V, W) that multiplies them.
# la_poly
\(p(2) = 0\). Which is a factor of \(p(z)\)? :: \(z - 2\) :: \(z + 2\) :: \(2z\) >> A zero λ gives the factor z − λ.
At most how many zeros has a nonzero polynomial of degree 4? :: \(4\) :: \(5\) :: No limit >> Each zero takes out one linear factor.
Over \(\mathbb{C}\), how does every nonconstant polynomial factor? :: Completely into linear factors :: Into quadratics at best >> Over the reals some quadratics, such as x² + 1, stay.
# la_eig
What makes \(\lambda\) an eigenvalue of \(T\)? :: \(Tv = \lambda v\) for some \(v \ne 0\) :: \(Tv = \lambda v\) for every \(v\) :: \(T\lambda = 0\) >> One nonzero vector that is only scaled.
Can the vector \(0\) be an eigenvector? :: No :: Yes >> T0 = λ0 for every λ, so it would say nothing.
Can the number \(0\) be an eigenvalue? :: Yes, when T is not injective :: No >> Then Tv = 0 for some nonzero v.
# la_minpoly
What are the zeros of the minimal polynomial? :: Exactly the eigenvalues :: Some of the eigenvalues :: The eigenvectors >> All of them and nothing else.
The minimal polynomial is \(z^2 - 3z + 2\). What are the eigenvalues? :: \(1\) and \(2\) :: \(3\) and \(2\) :: \(-1\) and \(-2\) >> It factors as (z − 1)(z − 2).
\(q(T) = 0\). How does \(q\) relate to the minimal polynomial? :: It is a multiple of it :: It equals it :: It is a factor of it >> The minimal polynomial divides every polynomial that kills T.
# la_upper
Where are the eigenvalues of an upper-triangular matrix? :: On the diagonal :: In the first row :: In the last column >> Just read them off.
Over which field does every operator on a nonzero finite-dimensional space have an upper-triangular matrix in some basis? :: \(\mathbb{C}\) :: \(\mathbb{R}\) >> A rotation of the real plane has none.
An upper-triangular matrix has a 0 on its diagonal. Is it invertible? :: No, 0 is an eigenvalue :: Yes, if the rest is not 0 >> An eigenvalue 0 means a nonzero null space.
# la_diag
What does a diagonalizable operator have? :: A basis of eigenvectors :: Only one eigenvalue :: No zero eigenvalue >> In that basis its matrix is diagonal.
\(\dim V = 3\) and \(T\) has 3 distinct eigenvalues. Is it diagonalizable? :: Yes :: Not enough to say >> Eigenvectors for distinct eigenvalues are independent, so they are a basis.
The minimal polynomial is \((z - 2)^2\). Is \(T\) diagonalizable? :: No, a factor repeats :: Yes, 2 is an eigenvalue >> It must be a product of distinct linear factors.
# la_commute
\(ST = TS\). What does \(T\) do to an eigenspace of \(S\)? :: Keeps it inside itself :: Sends it to 0 :: Nothing in particular >> It is invariant under T.
Two diagonalizable operators commute. What do they share? :: A basis of eigenvectors :: Their eigenvalues :: Their null space >> Both are diagonal in that basis.
Do any two operators commute? :: No :: Yes >> Order matters: ST and TS are usually different.
# la_inner
In which slot is the inner product linear, in Axler's convention? :: The first :: The second :: Neither >> In the second slot scalars come out conjugated.
What is \(\langle v, u\rangle\) in terms of \(\langle u, v\rangle\)? :: Its conjugate :: Its negative :: Always equal >> Over the reals the conjugate changes nothing.
\(\langle v, v\rangle = 0\). What is \(v\)? :: \(0\) :: A unit vector :: Any vector >> That is definiteness.
# la_cs
What does \(u \perp v\) mean? :: \(\langle u, v\rangle = 0\) :: \(\|u\| = \|v\|\) :: \(u = -v\) >> Orthogonal is inner product 0.
\(\|u\| = 2\), \(\|v\| = 5\). How large can \(|\langle u, v\rangle|\) be? :: \(10\) :: \(7\) :: No limit >> Cauchy–Schwarz: at most the product of the norms.
When does Cauchy–Schwarz hold with equality? :: One vector is a multiple of the other :: The vectors are orthogonal :: The norms are equal >> Orthogonal vectors give 0, the smallest value.
# la_gs
What does orthonormal add to orthogonal? :: Every length is 1 :: The list spans :: The vectors are real >> Normal here means norm 1.
In an orthonormal basis, what is the coefficient of \(e_k\) in \(v\)? :: \(\langle v, e_k\rangle\) :: \(\|v\|\) :: \(\langle e_k, e_k\rangle\) >> No system to solve: one inner product each.
What does Gram–Schmidt subtract from the next vector? :: Its projections on the earlier ones :: The earlier vectors :: Its length >> What is left is orthogonal to them; then divide by the norm.
# la_proj
Which vector of \(U\) is closest to \(v\)? :: \(P_Uv\) :: \(0\) :: Any unit vector of U >> The orthogonal projection.
Where does \(v - P_Uv\) lie? :: In \(U^\perp\) :: In \(U\) >> The leftover is orthogonal to all of U.
\(\dim V = 7\), \(\dim U = 3\). What is \(\dim U^\perp\)? :: \(4\) :: \(3\) :: \(10\) >> V is the direct sum of U and its complement.
# la_adj
Which equation defines the adjoint? :: \(\langle Tv, w\rangle = \langle v, T^*w\rangle\) :: \(\langle Tv, w\rangle = \langle T^*v, w\rangle\) :: \(TT^* = I\) >> T moves to the other slot as T*.
In orthonormal bases, what is the matrix of \(T^*\)? :: The conjugate transpose :: The inverse :: The same matrix >> Flip rows and columns, and conjugate.
\(T : V \to W\). Where does \(T^*\) go? :: From W to V :: From V to W >> It runs backwards.
# la_sa
\(T = T^*\). What are its eigenvalues? :: Real :: Positive :: Purely imaginary >> Real, but they may be negative.
What makes \(T\) normal? :: \(TT^* = T^*T\) :: \(T = T^*\) :: \(TT^* = I\) >> Every self-adjoint operator is normal, but not the other way round.
\(T\) is normal. How do eigenvectors for different eigenvalues lie? :: Orthogonal to each other :: Parallel :: In no special way >> For operators in general they are only independent.
# la_spectral
Over \(\mathbb{R}\), which operators have an orthonormal basis of eigenvectors? :: The self-adjoint ones :: The normal ones :: All of them >> A real rotation is normal and may have no eigenvector at all.
Over \(\mathbb{C}\), which ones do? :: The normal ones :: Only the self-adjoint ones :: All of them >> Normal is enough, and needed, over the complex numbers.
A real symmetric matrix. Is it diagonalizable? :: Yes, always :: Only with distinct eigenvalues >> Symmetric means self-adjoint in the standard basis.
# st_lm
A coefficient of 2 on hours, with age also in the model. What does it compare? :: Cases one hour apart with the same age :: Any two cases one hour apart :: One person before and after >> The other predictors are held the same.
Which assumption matters most? :: The rows are independent :: The predictors are normal :: The slope is positive >> Dependent rows make the standard errors wrong.
Must the predictors be normally distributed? :: No :: Yes >> The normality in the model is about the errors.
# st_lik
What does maximum likelihood choose? :: The parameter that makes the data most probable :: The most probable parameter :: The simplest model >> The likelihood is a statement about the data given the parameter.
Two models of the same responses: AIC 210 and 204. Which is preferred? :: The one with 204 :: The one with 210 >> Lower is better.
What does \(2k\) do in the AIC? :: It charges for each parameter :: It rewards a large sample :: It measures the fit >> k is the number of estimated parameters.
# st_dist
Goals scored in a game. Which distribution is the first to try? :: Poisson :: Binomial :: Normal >> A count with no fixed upper limit.
Free throws made out of 10. Which distribution? :: Binomial :: Poisson :: Gamma >> Successes out of a known number of tries.
Counts that vary far more than their mean. Which distribution? :: Negative binomial :: Poisson :: Bernoulli >> A Poisson variance equals its mean.
Waiting times, positive with a long right tail. Which distribution? :: Gamma :: Normal :: Binomial >> Positive and skewed.
# st_glm
What does the link function connect? :: The mean and the linear predictor :: The response and its error :: Two predictors >> g(μ) = η.
With a log link, on which scale is a coefficient? :: The log of the mean :: The mean itself >> Exponentiate it for a multiplier of the mean.
Which is not one of the three parts of a GLM? :: A random intercept :: A distribution for the response :: A linear predictor >> The third part is the link. Random effects make it a mixed model.
# st_odds
\(p = 0.75\). What are the odds? :: \(3\) :: \(0.75\) :: \(4\) >> 0.75 / 0.25.
The odds are 4. What is \(p\)? :: \(0.8\) :: \(0.75\) :: \(0.25\) >> 4 / (1 + 4).
The log odds are 0. What is \(p\)? :: \(0.5\) :: \(0\) :: \(1\) >> The odds are 1: even.
An odds ratio of 2. Does the probability double? :: No, the odds do :: Yes >> From p = 0.5 it goes to 0.67, not to 1.
# st_logistic
\(\beta_1 = 0.7\) and \(e^{0.7} \approx 2\). What does one more unit of \(x\) do? :: Doubles the odds :: Doubles the probability :: Adds 0.7 to the probability >> The coefficient acts on the log odds.
One unit doubles the odds. What do three units do? :: Multiply them by 8 :: Multiply them by 6 :: Triple them >> 2 × 2 × 2.
\(\beta_1 = 0.4\). At most how much does the probability change per unit, roughly? :: \(0.1\) :: \(0.4\) :: \(1.6\) >> Divide by 4.
# st_pois
\(e^{\beta_1} = 1.2\) in a Poisson regression. What does one more unit of \(x\) do? :: Raises the expected count by 20% :: Adds 1.2 to the count :: Raises the odds by 20% >> The effect multiplies the mean.
Players had different minutes on the ice. How do you model a rate? :: Offset of log(minutes) :: Drop the short ones :: Predict minutes >> The offset has a fixed coefficient of 1.
What does a Poisson distribution assume about the variance? :: It equals the mean :: It is constant :: It is 1 >> When it is larger you have overdispersion.
# st_over
\(X^2/df = 3\). What does that suggest? :: Overdispersion :: A perfect fit :: Too few predictors to run >> It should be near 1.
Under overdispersion, what goes wrong first in a Poisson fit? :: The standard errors are too small :: The estimates are far too large :: The counts turn negative >> So effects look surer than they are.
What do you do first? :: Look for something missing from the model :: Remove the large counts :: Switch to a normal model >> A missing predictor or group can be the cause. Then consider a negative binomial.
\(\hat\phi = 4\). By what do you multiply the standard errors? :: \(2\) :: \(4\) :: \(16\) >> By the square root.
# st_compare
Nested models, one added parameter, the deviance drops by 5. Compare it with what? :: \(3.84\) :: \(5.99\) :: \(1.96\) >> 5 is over 3.84, so the parameter earns its place at the 5% level.
Two models of the same data, neither inside the other. What compares them? :: AIC :: The drop in deviance >> The chi-squared test needs nested models.
A test gives p = 0.4. What have you shown? :: There is no clear evidence of an effect :: There is no effect >> Absence of evidence is not evidence of absence.
# st_groups
What does \(\rho\) measure? :: The share of the variance between groups :: The number of groups :: The slope within groups >> 0 means groups tell you nothing, 1 means everyone in a group is the same.
\(\rho = 0.1\) and groups of 11. What is the design effect? :: \(2\) :: \(1.1\) :: \(11\) >> 1 + 10 × 0.1.
400 pupils, design effect 4. What is the effective sample size? :: \(100\) :: \(400\) :: \(1600\) >> 400 / 4.
# st_ri
What differs between groups in a random intercept model? :: The height of the line :: The slope of the line :: Nothing >> Parallel lines.
How do you write a random intercept in R? :: (1 | group) :: (group | 1) :: 1 + group >> Read it as: an intercept for each group.
How many parameters does the random part add, however many groups there are? :: One variance :: One for each group >> The group effects are drawn from one normal distribution.
# st_rs
What does (1 + x | group) let vary? :: The intercept and the slope of x :: Only the slope of x :: Only the intercept >> Each group gets its own line.
The average slope is 5 with a standard deviation of 1. Where do about 95% of the slopes lie? :: From 3 to 7 :: From 4 to 6 :: From 0 to 10 >> Two standard deviations either side.
What is in the random part besides the two variances? :: A correlation :: A third variance :: Nothing >> It says if groups that start high also climb faster.
# st_shrink
Which group is pulled hardest toward the overall mean? :: The smallest :: The largest :: All the same >> It has the least data of its own.
\(w = 0.8\), the group mean is 10 and the overall mean 5. What is the estimate? :: \(9\) :: \(7.5\) :: \(6\) >> 0.8 × 10 + 0.2 × 5.
A group with a huge \(n\). What is its \(w\)? :: Near 1 :: Near 0 :: One half >> It keeps its own mean.
# st_nested
Pupils in classes in schools. Nested or crossed? :: Nested :: Crossed >> Each class belongs to one school.
Every student answers every item. Nested or crossed? :: Crossed :: Nested >> Each item meets many students, and each student many items.
A predictor describes the school. What is its sample size? :: The number of schools :: The number of pupils >> Pupils in one school share the value.
# st_infer
You compare models with different fixed effects. ML or REML? :: ML :: REML >> REML likelihoods are only comparable with the same fixed effects.
You report the variances of the final model. ML or REML? :: REML :: ML >> ML makes the variances a little too small.
The usual test of whether a variance is 0. How is its p-value? :: Too large :: Too small :: Exact >> 0 is at the edge of what a variance can be.
# st_acf
What is \(\rho_1\)? :: The correlation of the series with itself one step back :: The first value :: The trend >> Lag 1.
White noise with \(n = 100\). Within what do most autocorrelations stay? :: \(\pm 0.2\) :: \(\pm 0.02\) :: \(\pm 1\) >> 2 / √100.
The autocorrelations fall off very slowly. What does that suggest? :: The series is not stationary :: White noise :: A sample that is too small >> A trend or a random walk does this.
Monthly data with a spike at lag 12. What is it? :: A season :: A random walk :: An outlier >> A year apart is alike.
# st_ar
AR(1) with \(\phi = 0.5\). What is the autocorrelation at lag 2? :: \(0.25\) :: \(0.5\) :: \(1\) >> 0.5 squared.
Mean 10, now at 14, \(\phi = 0.5\). What is the forecast one step ahead? :: \(12\) :: \(14\) :: \(7\) >> Half of the distance of 4 is left.
Where does an AR(1) forecast go far ahead? :: To the mean :: To the last value :: To 0 >> The distance shrinks by φ at each step.
When is an AR(1) stationary? :: \(|\phi| \lt 1\) :: \(\phi > 0\) :: Always >> At φ = 1 it is a random walk.
# st_arima
What does the d in ARIMA(p, d, q) count? :: Differences taken :: Past values :: Past shocks >> p is the past values, q the shocks.
What is the forecast of a random walk without drift? :: Its last value :: Its mean :: Its trend line >> The steps ahead average 0.
What happens to the forecast error of a random walk further ahead? :: Its variance keeps growing :: It levels off :: It shrinks >> One more shock is added at each step.
# st_tsreg
Errors are positively autocorrelated. What does ordinary regression get wrong? :: The standard error is too small :: The slope is biased :: Nothing >> Neighbouring points repeat each other, so there is less information than rows.
Two unrelated random walks are regressed on each other. What can happen? :: A strong but false relation :: The slope is always 0 >> That is spurious regression.
On which data do you test a forecast? :: Later data than it was fitted on :: Rows picked at random :: The same data >> Random rows let the model see the future.
# st_spat
Disease rates by county. What kind of data? :: Areal :: Geostatistical :: Point pattern >> One value for each region.
Rainfall measured at 40 stations. What kind of data? :: Geostatistical :: Areal :: Point pattern >> A quantity that exists everywhere, measured at some places.
Moran's I is well above 0. What are neighbours like? :: Alike :: Opposite :: Unrelated >> Below 0 they would tend to differ.
# st_vario
What is the sill? :: The height where it levels off :: The height near distance 0 :: The distance where it levels off >> The other two are the nugget and the range.
Two sites are farther apart than the range. How are they related? :: Hardly at all :: Strongly :: Negatively >> Beyond the range, distance no longer matters.
A small \(\gamma(d)\) means values at that distance are what? :: Alike :: Different :: Missing >> It is half the average squared difference.
# st_krig
What do the weights in ordinary kriging add up to? :: \(1\) :: \(0\) :: The number of sites >> That keeps the prediction unbiased.
Three sites stand close together and one alone, all equally far away. Which gets the most weight? :: The one alone :: Each of the three :: All the same >> The three say nearly the same thing and share their weight.
Where is the kriging error largest? :: Far from the sites :: At the sites :: The same everywhere >> There is less to lean on.
# st_choose
What do you ask first? :: What one row is, and which rows are related :: Which model has the best fit :: Whether p is small >> That gives the structure.
Which question picks the distribution? :: What values can the response take? :: How many predictors are there? :: Which rows are related? >> Counts, yes or no, positive amounts, and so on.
Yes or no answers from the same people many times. Which model? :: Logistic with a random intercept :: Linear regression :: Poisson >> Binary response, rows grouped by person.
# qf_add
83 − 47 by counting up. What are the steps? :: 3 to 50, then 33: 36 :: 7 off, then 40 off, then add 3 :: 80 − 40 = 40 >> From 47 to 50 is 3, from 50 to 83 is 33.
From which side do you add in your head? :: The left :: The right >> Say the running total, big parts first.
48 + 76? :: 124 :: 114 :: 126 >> 40 + 70 is 110, then 8 + 6 is 14.
# qf_mul
19 × 21, by the square trick? :: 400 − 1 :: 400 + 1 :: 361 + 21 − 1 >> Both are 1 away from 20: 20² − 1².
How do you do 7 × 48 fast? :: 7 × 50 − 14 :: 7 × 50 − 2 :: 7 × 40 + 8 >> Round up by 2, then take off 7 twos.
47 × 53? :: 2,491 :: 2,509 :: 2,500 >> 50² − 3² = 2,500 − 9.
# qf_fast
What takes you past 60 in the arithmetic game? :: Knowing facts by heart :: A cleverer method :: Typing faster >> Method costs seconds that recall does not.
What do you train first? :: Your slowest kind :: Your best kind :: Everything equally >> That is where the seconds are.
Which of these should you know cold? :: 16² = 256 :: 837 × 46 >> Tables, tens to 100, doubles and squares.
# qf_pct
16% of 25? :: 4 :: 6.25 :: 8 >> The same as 25% of 16.
Up 10%, then down 10%. Where are you? :: Down 1% :: Back at the start :: Up 1% >> 1.1 × 0.9 = 0.99.
From 80 to 100 is what change? :: +25% :: +20% >> Divide by the start: 20 / 80.
# qf_est
At 6% a year, about how long until money doubles? :: 12 years :: 6 years :: 17 years >> 72 / 6.
You round one factor up in a product. How do you round the other? :: Down :: Up >> The errors then partly cancel.
About how much is 2²⁰? :: A million :: A billion :: Twenty thousand >> 1,000 × 1,000.
# qf_count
How likely is a 7 with two dice? :: 6/36 :: 1/12 :: 7/36 >> Six of the 36 rolls.
Chance of A or B when both can happen? :: Add, minus the overlap :: Add :: Multiply >> The overlap was counted twice.
Two dice. How likely is a total of 12? :: 1/36 :: 1/12 :: 2/36 >> Only six and six.
# qf_comb
In how many ways can you pick 2 people out of 10? :: 45 :: 90 :: 20 >> 10 × 9 / 2: order does not matter.
In how many orders can 4 books stand? :: 24 :: 16 :: 4 >> 4 × 3 × 2 × 1.
Exactly 2 heads in 4 flips? :: 6/16 :: 2/4 :: 4/16 >> C(4, 2) = 6 of the 16 sequences.
# qf_not
At least one six in two rolls? :: 1 − (5/6)² :: 2/6 :: (1/6)² >> One minus the chance of none: 11/36.
What is the opposite of “at least one”? :: None :: Exactly one :: All >> Which is why 1 − none works.
For which wording is 1 − (1 − p)ⁿ right? :: At least one in n independent tries :: Exactly one in n tries :: All n tries >> The tries must be independent.
# qf_cond
Two cards without putting back. Chance of two aces? :: 4/52 × 3/51 :: 4/52 × 4/52 :: 8/52 >> One ace and one card fewer the second time.
A die shows an even number. Chance that it is a 6? :: 1/3 :: 1/6 :: 1/2 >> Keep only 2, 4 and 6, and recount.
What does “given B” do to the outcomes? :: Leaves only those in B :: Leaves only those in A :: Changes nothing >> B is the new whole.
# qf_bayes
Prior odds 1 to 9. The evidence is 9 times as likely if true. Odds now? :: 1 to 1 :: 9 to 1 :: 1 to 81 >> Multiply: 1/9 × 9.
A rare disease and a 95% accurate test come back positive. Is it probably the disease? :: Not if it is rare enough :: Yes, 95% >> The false alarms among the many healthy can outnumber the true cases.
What multiplies the prior odds? :: Chance of the evidence if true ÷ if false :: Chance of the evidence if true :: The posterior >> A ratio, not one chance alone.
# qf_ev
Win $10 with chance 0.3, else nothing. Fair price? :: $3 :: $10 :: $7 >> 10 × 0.3.
The EV is $3.50 and you pay $3. What is your edge? :: $0.50 :: $3.50 :: $6.50 >> EV minus the price.
What is the EV of one fair die? :: 3.5 :: 3 :: 4 >> The average of 1 to 6. You can never roll it.
# qf_lin
Do expected values add when the pieces depend on each other? :: Yes, always :: Only when independent >> That is what makes it so useful.
Expected total of ten dice? :: 35 :: 30 :: 60 >> 10 × 3.5.
Expected number of sixes in 12 rolls? :: 2 :: 6 :: 1 >> 12 × 1/6.
# qf_wait
Average number of rolls until the first six? :: 6 :: 3 :: 36 >> 1 / p.
Five rolls without a six. How many more on average? :: 6 :: 1 :: 5 >> The wait starts afresh: the die has no memory.
How do you find the wait for a pattern such as HH? :: Write E from what the first flip leads to :: 1 ÷ chance of HH, always >> For HH the wait is 6, not 4.
# qf_stop
Where do you start solving a stopping game? :: At the last turn :: At the first turn >> The value of the last turn tells you when to stop before it.
A die, one reroll allowed. When do you keep the first roll? :: 4 or more :: 3 or more :: Only 6 >> A reroll is worth 3.5.
When do you stop? :: What you hold beats the value of going on :: You are ahead :: You have lost twice >> Compare the two, nothing else.
# qf_var
100 fair flips. What is the spread (one standard deviation)? :: 5 heads :: 10 heads :: 50 heads >> √100 / 2.
Four times as many independent bets. What happens to the spread? :: It doubles :: It quadruples :: It stays >> It grows with the square root.
Which add for independent variables? :: Variances :: Standard deviations >> Take the root at the end.
# qf_odds
A contract that pays $1 trades at 40 cents. What chance does that price say? :: 40% :: 60% :: 4% >> Price in cents is the chance in percent.
You think 50%, the price is 40 cents. What do you do? :: Buy :: Sell :: Nothing >> Edge: 50 − 40 = 10 cents.
You think 30%, the price is 40 cents. What do you do? :: Sell :: Buy :: Nothing >> It is worth 30 to you.
# qf_arb
Exactly one of three outcomes pays 100. The best asks are 30, 30 and 35. What do you do? :: Buy all three :: Sell all three :: Nothing >> 95 paid, 100 back for sure.
What makes a trade an arbitrage? :: It never loses in any outcome :: It wins on average :: It is cheap >> A good average with a possible loss is a bet, not an arbitrage.
The best asks of all outcomes add to 104. Can you buy them all for a sure profit? :: No, you pay 104 for 100 :: Yes >> Look at the bids instead: above 100, selling them all works.
# qf_kelly
Even money, you win 60%. What share does Kelly bet? :: 20% :: 60% :: 10% >> 2 × 0.6 − 1.
Even money, you win 50%. How much? :: Nothing :: 50% :: 10% >> No edge, no bet.
What does half Kelly keep? :: Three quarters of the growth :: Half of the growth :: All of the growth >> With half the swings.
# qf_quote
You want to buy right now. Which price do you pay? :: The ask :: The bid :: The middle >> They sell at the ask.
The market is 48 at 52 and you think 55. What do you do? :: Buy at 52 :: Sell at 48 :: Nothing >> Fair is above the ask.
The market is 48 at 52 and you think 50. What do you do? :: Nothing :: Buy at 52 :: Sell at 48 >> Fair is inside the spread, so neither side has an edge.
# qf_make
What is the middle of your market? :: Your expected value :: The last price :: A round number >> Given everything you can see.
You are very unsure of the value. How do you quote? :: Wider :: Tighter :: The same >> The width pays for what you do not know.
Fair is 50 and you want 2 on each side. What is your market? :: 48 at 52 :: 50 at 54 :: 49 at 51 >> Equal steps out from the middle.
# qf_adverse
Someone buys from you at your ask. Which way do you move? :: Up :: Down :: Not at all >> The trade is evidence that it is worth more.
The other side may know more than you. How do you quote? :: Wider :: Tighter :: The same >> You need more room for the trades you lose.
Someone sells to you at your bid. What does it suggest? :: It may be worth less :: It may be worth more :: Nothing >> So lower your price.
# qf_inv
You are too long. What do you do to your quotes? :: Lower both :: Raise both :: Raise the bid only >> A lower ask invites buyers and a lower bid turns sellers away.
You are too short. What do you do to your quotes? :: Raise both :: Lower both >> You want to buy.
You are long a stock. Which hedge fits? :: Short something that moves with it :: Buy something that moves with it :: Buy more of it >> The gains and losses then cancel.
# nf_sec
Which is a security? :: A variable annuity :: A fixed annuity :: Whole life insurance >> Variable means the customer carries the investment risk.
Which is not one of the four parts of the Howey test? :: A guaranteed return :: A common enterprise :: The efforts of others >> The four: money, common enterprise, expected profit, efforts of others.
Who is not a person under the Act? :: A minor :: A corporation :: A state government >> Nor are the dead, or someone declared incompetent.
# nf_bd
A broker-dealer has an office in the state. When must it register there? :: Always :: Only with retail customers :: Only with more than five customers >> An office decides it.
No office in the state, and its only customers there are banks and insurers. Must it register? :: No :: Yes >> Institutions, issuers and other broker-dealers are free.
An existing customer is on holiday in another state. May the firm without an office there take the order? :: Yes :: No, it must register first >> A customer who is only passing through does not count.
# nf_ag
Who takes orders for a broker-dealer but has a clerical title? What are they? :: An agent :: Clerical staff, exempt >> The work decides, not the title.
A person sells for an issuer, and the securities are exempt U.S. Treasuries. Agent? :: No :: Yes >> Representing an issuer in exempt securities like these is out.
An issuer's employee sells its shares to fellow employees. When is that person not an agent? :: When there is no commission :: Always :: Never >> Pay for the sales brings them in.
# nf_ag2
How soon must an ordinary change to a U4 be filed? :: 30 days :: 10 days :: 90 days >> 10 days is for a statutory disqualification.
How soon is a U5 filed after someone leaves? :: 30 days :: 10 days :: One year >> 30 days from the termination.
An agent moves from one broker-dealer to another. Who tells the state? :: The agent and both firms :: Only the old firm :: Only the agent >> All three.
An agent was convicted of a felony that has nothing to do with money, four years ago. Must it be disclosed, and can it bar them? :: Yes, any felony within 10 years :: No, only securities felonies count >> For misdemeanors it is only the ones about securities or money.
# nf_ia
Which three things make an investment adviser? :: Advice, as a business, for pay :: Advice, an office, a licence :: Orders, custody, pay >> All three must be there.
From what assets under management must an adviser register with the SEC? :: $110 million :: $25 million :: $50 million >> From 100 it may, at 110 it must.
An adviser with no office in the state has four retail clients there in twelve months. Must it register? :: No, five or fewer is allowed :: Yes >> The limit is five, not counting institutions.
May an adviser hand your contract to another firm on its own? :: No, only with your consent :: Yes, with 30 days' notice >> Contracts cannot be assigned without it.
# nf_iar
Can an individual be “federal covered”? :: No, only firms can :: Yes, if the firm is >> Representatives register with states.
A representative of a federal covered adviser. Where do they register? :: Where they have a place of business :: Wherever they have a client :: Nowhere >> The place of business decides.
A representative leaves a federal covered adviser. Who reports it? :: The individual :: The firm >> With a state-registered adviser it is the firm.
# nf_proc
When does a registration become effective if nothing is wrong? :: 30 days after filing :: 10 days after filing :: At once >> At noon of the 30th day.
When do the registrations of firms and individuals expire? :: December 31 :: One year after approval :: June 30 >> Each one is renewed every year.
How long must an investment adviser keep its records? :: Five years :: Three years :: Ten years >> Three is for broker-dealers.
# nf_sreg
A security is being registered with the SEC as well. Which way in the state? :: Coordination :: Qualification :: None is needed >> Both go effective together.
An offering in one state only, not filed with the SEC. Which way? :: Qualification :: Coordination >> The state itself looks at everything.
Shares listed on the New York Stock Exchange. What are they? :: Federal covered :: Registered by qualification :: Exempt from the antifraud rules >> The state cannot make them register.
How long does the registration of a security last? :: One year from its effective date :: Until December 31 :: Three years >> December 31 is for firms and people.
# nf_ex
A security is exempt from registration. Do the antifraud rules apply? :: Yes, always :: No >> Nothing is exempt from those.
How many offers does the limited offering allow in 12 months? :: 10 :: 25 :: 35 >> Offers, not sales, and institutions do not count.
Commercial paper is exempt up to which maturity? :: 9 months :: 12 months :: 3 months >> 270 days, in units of $50,000, with a top rating.
# nf_adm
An offer goes from Iowa to a buyer in Ohio, who accepts there. Which states have jurisdiction? :: Both :: Only Iowa :: Only Ohio >> From, to, or accepted in the state.
What two things does revoking a registration take? :: A ground, and the public interest :: A conviction, and a fine :: A complaint, and a hearing >> One without the other is not enough.
How many days do you have to appeal an order to the court? :: 60 :: 15 :: 30 >> 15 is for the hearing you ask for.
# nf_liab
What is the most a criminal conviction can bring under the Act? :: 3 years and $5,000 :: 5 years and $3,000 :: 10 years and $10,000 >> And it must be charged within 5 years.
How long does a buyer have to sue? :: 3 years from the sale or 2 from discovery, the earlier :: 5 years from the sale :: 2 years from the sale >> Whichever comes first.
What does the buyer get back? :: Price, interest, costs and fees, less income received :: Three times the loss :: The price only >> It puts them back where they began.
# nf_disc
May an agent say that the Administrator approved a security? :: Never :: Yes, if it is registered >> Registration is not approval.
What does SIPC cover up to? :: $500,000, of which $250,000 cash :: $250,000, of which $100,000 cash :: Everything >> Per customer, in a failed firm.
A stock falls by half. What does SIPC pay? :: Nothing :: The loss up to $500,000 >> It covers missing assets of failed firms, not prices.
# nf_acct
A customer says: “Buy 100 shares of X today, at whatever time you think best.” Is that discretion? :: No, only time and price are left :: Yes >> Security, side and size were all given.
A customer says: “Buy some tech stock for me.” What do you need? :: Written authority beforehand :: A phone note afterwards :: Nothing >> The security and the size are left to you.
When must the options disclosure document be given? :: At or before account approval :: Within 15 days :: After the first trade >> 15 days is for the signed agreement.
How much must a customer put up for stock bought on margin? :: 50% :: 25% :: 75% >> Regulation T.
# nf_comm
The same message goes to 30 retail people in a week. What is it? :: Retail communication, approved first :: Correspondence :: Institutional >> More than 25 within 30 days.
May you discuss a customer's order in a private chat app the firm does not keep? :: No :: Yes, if both agree >> Business only on channels with records.
A customer complains by email. What do you do? :: Pass it to a supervisor :: Settle it yourself :: Wait for a letter >> Email is written, so it is a complaint.
# nf_comp
The firm sells a customer stock from its own inventory. What does it charge? :: A markup :: A commission :: Both >> It acts as principal.
May a firm take a commission and a markup on the same trade? :: Never :: Yes, if disclosed >> It is agent or principal, never both.
Which may be paid for with soft dollars? :: Research :: Office rent :: Travel to a seminar >> What helps the investment decisions.
# nf_cust
A customer who is a bank. May an agent borrow from it? :: Yes, lending is its business :: No, never >> The same goes for a broker-dealer.
What does sharing in a customer's account take? :: Written consent of the customer and the firm :: A note in the file :: Nothing >> And it is for agents, not for adviser representatives.
An adviser can take its fee straight out of client accounts. Is that custody? :: Yes :: No, it never holds the money >> Being able to take it counts.
# nf_trade
What decides whether trading is churning? :: The customer's needs and objectives :: More than ten trades a month :: Whether it lost money >> There is no fixed number.
A friend passes on material, nonpublic news and you trade. Who is liable? :: Both of you :: Only the friend :: Only you >> Tipper and tippee.
You hear inside information by accident. What do you do? :: Tell your firm and do not trade :: Trade before it is public :: Tell your customers >> Report it inside, and stay out.
# nf_conf
You want to sell a friend's private notes on the side. What must come first? :: Written notice to the firm, and its permission :: Telling it afterwards :: Nothing, it is your own time >> Otherwise it is selling away.
When must a control relationship with the issuer be disclosed? :: Before the trade :: On the yearly statement :: Only if asked >> It may be oral at first, and in writing by the end of the trade.
Suspected abuse of a 70-year-old customer. How long can a payout be held at first? :: Up to 15 business days :: Up to 60 days :: Not at all >> Report it to the Administrator and to adult protective services.
`);

if (typeof module !== "undefined") module.exports = { CHECKS: CHECKS };
