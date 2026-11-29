'''What is unsupervised learning?

In supervised learning, we provide data along with correct answers.

In unsupervised learning, we provide data without predefined answers or labels.

The model tries to discover patterns, similarities or groups within the data.
Real-world example: Customer segmentation
Imagine your e-commerce company has 10,000 customers.

You want to identify different customer groups.

You have information such as:
- Number of purchases.
- Average order value.
- Purchase frequency.
- Product preferences.
But you have not assigned any customer category.

The machine learning model can discover groups based on similarities.'''
from sklearn.cluster import KMeans

# Customer data:
# [Number of purchases, Average order value]

customers = [
    [2, 1000],
    [3, 1500],
    [4, 2000],
    [20, 10000],
    [22, 12000],
    [25, 15000]
]

# Create clustering model
model = KMeans(
    n_clusters=2,
    random_state=42,
    n_init=10
)

# Discover customer groups
model.fit(customers)

# Print cluster assignment
print(model.labels_)
