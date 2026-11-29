'''What is supervised learning?

Supervised learning means training a machine learning model using labeled data.

What does labeled data mean?

It means that the training dataset already contains the correct answers.

Imagine a teacher giving students questions along with the correct answers. Students learn by comparing their answers with the correct answers.

Machine learning works similarly.'''

from sklearn.tree import DecisionTreeClassifier

# Historical training data
# Distance in kilometres
# Previous delivery delays

X = [
    [5, 0],
    [10, 0],
    [20, 1],
    [50, 3],
    [60, 4],
    [80, 5]
]

# Correct historical results
# 0 = On time
# 1 = Delayed

y = [0, 0, 0, 1, 1, 1]

# Create machine learning model
model = DecisionTreeClassifier(
    random_state=42
)

# Train the model
model.fit(X, y)

# New order information
new_order = [[70, 4]]

# Predict the result
prediction = model.predict(new_order)

if prediction[0] == 1:
    print("Delivery may be delayed")
else:
    print("Delivery may be on time")