export const fallbackQuestions = {
    frontend: {
        easy: [
            "What is HTML and what is it used for?",
            "What is CSS and how does it style a webpage?",
            "What is JavaScript?",
            "What is React?",
            "What is JSX?",
            "What is a React component?",
            "What are props in React?",
            "What is state in React?",
            "What is responsive design?",
            "What is Flexbox?",
            "What is the difference between HTML and HTML5?",
            "What is a CSS class vs an ID?",
            "What is the DOM?",
            "What is the difference between inline, block, and inline-block elements?",
            "What is a media query?"
        ],
        medium: [
            "What is the Virtual DOM and why does React use it?",
            "What is useState and how do you use it?",
            "What is useEffect and when should you use it?",
            "What is the difference between props and state?",
            "What is the Context API?",
            "What are React Hooks and why were they introduced?",
            "What is React Router and how does routing work?",
            "What is event bubbling in JavaScript?",
            "What are closures in JavaScript?",
            "What is hoisting?",
            "What is the difference between == and === in JavaScript?",
            "What is async/await and how does it work?",
            "What is a Promise in JavaScript?",
            "What is CSS Grid and how does it differ from Flexbox?",
            "What is the difference between localStorage and sessionStorage?"
        ],
        hard: [
            "Explain the React reconciliation algorithm.",
            "How does React Fiber work under the hood?",
            "What is code splitting and how do you implement it in React?",
            "What is lazy loading and how does it improve performance?",
            "What is the difference between SSR and CSR?",
            "What is hydration in the context of React?",
            "Explain useMemo and when you would use it.",
            "Explain useCallback and how it differs from useMemo.",
            "What is tree shaking and how does it work in webpack?",
            "How would you approach optimizing a slow React application?",
            "What is the difference between controlled and uncontrolled components?",
            "Explain the concept of lifting state up in React.",
            "What are render props and how do they work?",
            "What is a Higher Order Component (HOC)?",
            "How would you implement infinite scrolling in React?"
        ]
    },

    backend: {
        easy: [
            "What is Node.js?",
            "What is Express.js?",
            "What is an API?",
            "What is REST?",
            "What is JSON?",
            "What is a server?",
            "What is HTTP and what are common HTTP methods?",
            "What is a database?",
            "What is the difference between GET and POST requests?",
            "What is an HTTP status code? Give examples.",
            "What is npm and what is it used for?",
            "What is a port in networking?",
            "What is an environment variable?",
            "What is a route in Express.js?",
            "What is CRUD?"
        ],
        medium: [
            "What is middleware in Express.js?",
            "What is JWT and how does authentication with it work?",
            "What is the difference between authentication and authorization?",
            "What is MongoDB and when would you use it over SQL?",
            "What is SQL and what are its core operations?",
            "What is CORS and why does it exist?",
            "What is an ORM and why would you use one?",
            "What is the difference between SQL and NoSQL databases?",
            "What is a RESTful API and what are its constraints?",
            "What is bcrypt and why is it used for passwords?",
            "What is pagination and why is it important in APIs?",
            "What is a database transaction?",
            "What is the purpose of a .env file?",
            "What is async error handling in Express.js?",
            "What is rate limiting and why is it important?"
        ],
        hard: [
            "Explain database indexing and when to use it.",
            "Explain load balancing and common strategies.",
            "What is microservices architecture and how does it differ from monolithic?",
            "What is caching and what are common caching strategies?",
            "Explain rate limiting and how you would implement it.",
            "What is the N+1 query problem and how do you solve it?",
            "Explain database sharding.",
            "What is event-driven architecture?",
            "Explain the CAP theorem.",
            "What is a message queue and when would you use one?",
            "How would you design a scalable REST API from scratch?",
            "What is connection pooling in databases?",
            "What is horizontal vs vertical scaling?",
            "How do you handle zero-downtime deployments?",
            "Explain the ACID properties of a database."
        ]
    },

    fullstack: {
        easy: [
            "What is full stack development?",
            "What is the frontend?",
            "What is the backend?",
            "What is a database?",
            "What is HTTP?",
            "What is an API?",
            "What is JSON?",
            "What is a web server?",
            "What is the difference between frontend and backend?",
            "What is a URL and how does it work?",
            "What is responsive design?",
            "What is a framework and why do we use one?",
            "What is version control and what is Git?",
            "What is a package manager?",
            "What is localhost?"
        ],
        medium: [
            "Explain client-server architecture.",
            "What is authentication and how is it implemented?",
            "What is authorization and how does it differ from authentication?",
            "What is a REST API?",
            "What is CRUD and how does it map to HTTP methods?",
            "What is the MVC pattern?",
            "What is state management and why is it needed?",
            "What is CORS and how do you handle it?",
            "What is the difference between SSR and CSR?",
            "What is session-based vs token-based authentication?",
            "What is an ORM?",
            "What is a .env file and why is it important?",
            "How do you connect a React frontend to a Node.js backend?",
            "What is a webhook?",
            "What is middleware?"
        ],
        hard: [
            "Explain scalability and how you would scale a full stack app.",
            "How would you deploy a MERN application to production?",
            "What is CI/CD and how would you set it up?",
            "Explain Docker and containerization.",
            "Explain system design basics with an example.",
            "How would you implement role-based access control (RBAC)?",
            "What is a monorepo and what are its tradeoffs?",
            "How would you handle file uploads securely in a full stack app?",
            "What is WebSocket and how does it differ from HTTP?",
            "Explain optimistic UI updates.",
            "How do you secure a REST API?",
            "What is GraphQL and how does it differ from REST?",
            "How would you architect a multi-tenant SaaS application?",
            "What is a reverse proxy and why is Nginx commonly used?",
            "How would you implement real-time notifications in a full stack app?"
        ]
    },

    react: {
        easy: [
            "What is React and why is it popular?",
            "What is a component in React?",
            "What is JSX?",
            "What are props?",
            "What is state in React?",
            "What is the virtual DOM?",
            "What is create-react-app?",
            "What is the difference between a class component and a functional component?",
            "What is React DevTools?",
            "What is the purpose of the key prop in lists?",
            "How do you render a list in React?",
            "What is conditional rendering in React?",
            "What is an event handler in React?",
            "What is the difference between controlled and uncontrolled inputs?",
            "What is the root element in a React app?"
        ],
        medium: [
            "What is useState and how does it work?",
            "What is useEffect and what are its dependencies?",
            "What is the Context API and when would you use it?",
            "What is React Router and how does it work?",
            "What are React Hooks? Name five common ones.",
            "What is prop drilling and how do you avoid it?",
            "What is the difference between useEffect with [] vs no dependency array?",
            "What is a Higher Order Component?",
            "What are render props?",
            "What is useRef and when would you use it?",
            "What is useReducer and when is it better than useState?",
            "What is lazy loading with React.lazy()?",
            "What is the React reconciliation process?",
            "What is the difference between React.memo and useMemo?",
            "How do you handle forms in React?"
        ],
        hard: [
            "Explain the React Fiber architecture.",
            "How does React's reconciliation algorithm work?",
            "What is concurrent mode in React?",
            "Explain the Suspense API and its use cases.",
            "How would you implement a custom hook?",
            "What is code splitting and how do you implement it in React?",
            "How would you optimize a React app with 10,000 list items?",
            "Explain useCallback and when it prevents unnecessary renders.",
            "Explain useMemo and give a real-world example.",
            "What are portals in React and when would you use them?",
            "What is an error boundary in React?",
            "How does React handle synthetic events?",
            "What is the stale closure problem in React hooks?",
            "How would you implement undo/redo functionality in React?",
            "What is the difference between Redux, Zustand, and Context API for state management?"
        ]
    },

    java: {
        easy: [
            "What is Java?",
            "What is the JVM?",
            "What is the difference between JDK, JRE, and JVM?",
            "What are primitive data types in Java?",
            "What is an object in Java?",
            "What is a class in Java?",
            "What is inheritance in Java?",
            "What is a constructor?",
            "What is the difference between == and .equals() in Java?",
            "What is a String in Java?",
            "What are access modifiers in Java?",
            "What is the static keyword?",
            "What is the final keyword?",
            "What is an array in Java?",
            "What is a loop in Java? Name the types."
        ],
        medium: [
            "What is polymorphism in Java?",
            "What is encapsulation?",
            "What is abstraction?",
            "What is an interface in Java?",
            "What is the difference between an abstract class and an interface?",
            "What is exception handling in Java?",
            "What is the difference between checked and unchecked exceptions?",
            "What is a Collection in Java?",
            "What is the difference between ArrayList and LinkedList?",
            "What is HashMap in Java?",
            "What is multithreading?",
            "What is synchronization in Java?",
            "What is the difference between Stack and Queue?",
            "What is autoboxing in Java?",
            "What is the difference between String, StringBuffer, and StringBuilder?"
        ],
        hard: [
            "Explain Java memory management and garbage collection.",
            "What is the Java Stream API?",
            "What are lambda expressions in Java?",
            "Explain the Java Collections Framework in depth.",
            "What is the difference between HashMap and ConcurrentHashMap?",
            "What are design patterns? Explain Singleton and Factory.",
            "What is the volatile keyword in Java?",
            "Explain deadlock and how to avoid it.",
            "What is the Java Memory Model?",
            "What is reflection in Java?",
            "Explain generics in Java.",
            "What is the difference between Callable and Runnable?",
            "What is a thread pool and when would you use one?",
            "What is dependency injection?",
            "Explain SOLID principles with Java examples."
        ]
    },

    python: {
        easy: [
            "What is Python?",
            "What are Python's key features?",
            "What is a variable in Python?",
            "What are Python data types?",
            "What is a list in Python?",
            "What is a tuple and how is it different from a list?",
            "What is a dictionary in Python?",
            "What is a function in Python?",
            "What is the difference between print() and return?",
            "What is indentation in Python?",
            "What is a for loop in Python?",
            "What is a while loop?",
            "What is an if-else statement?",
            "What is None in Python?",
            "What is pip?"
        ],
        medium: [
            "What is a Python module and a package?",
            "What are list comprehensions?",
            "What is a lambda function?",
            "What is the difference between deep copy and shallow copy?",
            "What are *args and **kwargs?",
            "What is object-oriented programming in Python?",
            "What is a class method vs a static method?",
            "What is inheritance in Python?",
            "What is exception handling in Python?",
            "What is a generator in Python?",
            "What is a decorator in Python?",
            "What is the difference between is and == in Python?",
            "What is a context manager and how does 'with' work?",
            "What is the GIL in Python?",
            "What are Python's built-in data structures?"
        ],
        hard: [
            "Explain Python's memory management.",
            "What are metaclasses in Python?",
            "Explain coroutines and asyncio in Python.",
            "What is the difference between multiprocessing and multithreading in Python?",
            "Explain Python's garbage collection mechanism.",
            "What is a descriptor in Python?",
            "What are slots in Python and why would you use them?",
            "How does Python's import system work?",
            "What is memoization and how do you implement it?",
            "Explain method resolution order (MRO) in Python.",
            "What is functional programming and how does Python support it?",
            "What are abstract base classes in Python?",
            "How would you design a REST API using FastAPI or Flask?",
            "What is the difference between a thread and a process?",
            "How would you optimize a slow Python script?"
        ]
    },

    dataanalyst: {
        easy: [
            "What is data analysis?",
            "What is the difference between mean, median, and mode?",
            "What is a SQL JOIN?",
            "What is data cleaning?",
            "What is a CSV file?",
            "What tools are commonly used for data analysis?",
            "What is a pivot table?",
            "What is the difference between structured and unstructured data?",
            "What is data visualization?",
            "What is Excel used for in data analysis?",
            "What is a bar chart vs a pie chart?",
            "What is a primary key in a database?",
            "What is a SELECT statement in SQL?",
            "What is a null value?",
            "What is descriptive statistics?"
        ],
        medium: [
            "How do you detect and handle outliers in data?",
            "What is the difference between supervised and unsupervised learning?",
            "How would you measure the success of a marketing campaign?",
            "What is A/B testing and how do you design one?",
            "What is normalization in databases?",
            "What is the difference between INNER JOIN and LEFT JOIN?",
            "What is data wrangling?",
            "What is a correlation and how is it measured?",
            "What is the difference between variance and standard deviation?",
            "What is a GROUP BY clause in SQL?",
            "What is ETL (Extract, Transform, Load)?",
            "What is a data warehouse?",
            "What is the difference between a data analyst and a data scientist?",
            "What is a KPI?",
            "What is Pandas used for?"
        ],
        hard: [
            "How would you design a churn prediction model?",
            "How would you build a real-time analytics dashboard?",
            "Explain advanced SQL window functions with examples.",
            "How do you ensure data quality in a large pipeline?",
            "Describe a complex analysis you've done and what you found.",
            "What is the difference between OLAP and OLTP?",
            "Explain the concept of data governance.",
            "How would you handle a dataset with 80% missing values?",
            "What is dimensionality reduction and when would you use it?",
            "Explain the bias-variance tradeoff.",
            "How do you interpret a ROC curve?",
            "What is feature engineering?",
            "How would you present complex data findings to a non-technical audience?",
            "What is cohort analysis?",
            "How would you detect data drift in production?"
        ]
    },

    datascientist: {
        easy: [
            "What is data science?",
            "What is machine learning?",
            "What is the difference between AI, ML, and deep learning?",
            "What is a training dataset?",
            "What is a model in machine learning?",
            "What is supervised learning?",
            "What is unsupervised learning?",
            "What is Python's role in data science?",
            "What is a feature in ML?",
            "What is a label in ML?",
            "What is overfitting?",
            "What is underfitting?",
            "What is a classification problem?",
            "What is a regression problem?",
            "What is NumPy used for?"
        ],
        medium: [
            "What is the bias-variance tradeoff?",
            "What is cross-validation?",
            "Explain precision, recall, and F1 score.",
            "What is a confusion matrix?",
            "What is the difference between bagging and boosting?",
            "What is a decision tree?",
            "What is a Random Forest?",
            "What is gradient descent?",
            "What is regularization (L1 vs L2)?",
            "What is feature engineering?",
            "What is dimensionality reduction?",
            "What is PCA?",
            "What is the difference between parametric and non-parametric models?",
            "What is a neural network?",
            "What is the role of a loss function?"
        ],
        hard: [
            "Explain how backpropagation works.",
            "What is a convolutional neural network (CNN)?",
            "What is an LSTM and when would you use it?",
            "Explain transfer learning.",
            "What is the attention mechanism in transformers?",
            "How would you handle severely imbalanced classes?",
            "What is hyperparameter tuning and what methods do you use?",
            "Explain model interpretability techniques like SHAP and LIME.",
            "How do you deploy a machine learning model to production?",
            "What is data drift and how do you monitor for it?",
            "What is a recommendation system and how would you build one?",
            "Explain the difference between generative and discriminative models.",
            "What is reinforcement learning?",
            "How would you design an A/B test for an ML model?",
            "What are the ethical considerations in machine learning?"
        ]
    },

    ml: {
        easy: [
            "What is machine learning?",
            "What is the difference between supervised and unsupervised learning?",
            "What is a training set vs a test set?",
            "What is a feature?",
            "What is a label?",
            "What is overfitting?",
            "What is underfitting?",
            "What is a classification task?",
            "What is a regression task?",
            "What is scikit-learn?",
            "What is a model?",
            "What is accuracy in ML?",
            "What is a dataset?",
            "What is data preprocessing?",
            "What is a hyperparameter?"
        ],
        medium: [
            "Explain gradient descent and its variants.",
            "What is cross-validation and why is it important?",
            "What is the bias-variance tradeoff?",
            "Explain precision, recall, and F1 score.",
            "What is regularization?",
            "What is a confusion matrix?",
            "What is the difference between L1 and L2 regularization?",
            "What is a decision tree?",
            "What is a Support Vector Machine (SVM)?",
            "What is k-nearest neighbors (KNN)?",
            "What is the difference between bagging and boosting?",
            "What is feature importance?",
            "What is dimensionality reduction?",
            "What is the curse of dimensionality?",
            "What is transfer learning?"
        ],
        hard: [
            "Explain backpropagation in neural networks.",
            "What is a convolutional neural network and how does it work?",
            "Explain the transformer architecture.",
            "What is reinforcement learning and how does Q-learning work?",
            "How would you handle class imbalance in a dataset?",
            "What is hyperparameter tuning and what strategies do you use?",
            "Explain SHAP values and model explainability.",
            "What is a GAN and how does it work?",
            "How do you detect and handle data drift in production?",
            "What is federated learning?",
            "Explain the attention mechanism.",
            "What is the difference between batch, mini-batch, and stochastic gradient descent?",
            "How would you productionize an ML model?",
            "What is an ensemble method and when would you use one?",
            "What are the ethical risks in ML and how do you mitigate them?"
        ]
    },

    devops: {
        easy: [
            "What is DevOps?",
            "What is CI/CD?",
            "What is version control?",
            "What is Git?",
            "What is a pipeline in DevOps?",
            "What is Docker?",
            "What is a container?",
            "What is Kubernetes at a high level?",
            "What is a cloud provider?",
            "What is infrastructure as code (IaC)?",
            "What is monitoring in DevOps?",
            "What is a deployment?",
            "What is a build?",
            "What is a staging environment?",
            "What is rollback?"
        ],
        medium: [
            "Explain the difference between Docker and a virtual machine.",
            "What is a Dockerfile and how do you write one?",
            "What is Kubernetes and what problems does it solve?",
            "What is a Helm chart?",
            "What is Terraform?",
            "What is Ansible?",
            "What is the difference between continuous integration and continuous deployment?",
            "What is blue-green deployment?",
            "What is canary deployment?",
            "What is a load balancer?",
            "What is a reverse proxy?",
            "What is observability (logs, metrics, traces)?",
            "What is an artifact in CI/CD?",
            "What is a container registry?",
            "What is secrets management?"
        ],
        hard: [
            "Design a complete CI/CD pipeline for a microservices application.",
            "How would you implement zero-downtime deployments?",
            "Explain Kubernetes networking in depth.",
            "How would you handle secrets securely in a Kubernetes cluster?",
            "What is GitOps and how does ArgoCD work?",
            "How would you design a disaster recovery strategy?",
            "Explain distributed tracing and tools like Jaeger.",
            "What is service mesh (Istio) and when would you use it?",
            "How would you scale a stateful application in Kubernetes?",
            "What is chaos engineering?",
            "How do you optimize Docker image build times?",
            "Explain infrastructure drift and how to prevent it.",
            "What is a pod disruption budget in Kubernetes?",
            "How would you implement auto-scaling in a cloud environment?",
            "What are the SRE principles and how do they apply to DevOps?"
        ]
    },

    cloud: {
        easy: [
            "What is cloud computing?",
            "What is the difference between IaaS, PaaS, and SaaS?",
            "What is AWS?",
            "What is Azure?",
            "What is Google Cloud Platform?",
            "What is a virtual machine in the cloud?",
            "What is object storage (e.g. S3)?",
            "What is a region and availability zone?",
            "What is a CDN?",
            "What is serverless computing?",
            "What is auto-scaling?",
            "What is a cloud database?",
            "What is a VPC?",
            "What is a security group?",
            "What is the shared responsibility model?"
        ],
        medium: [
            "What is the difference between horizontal and vertical scaling?",
            "What is a load balancer in AWS (ALB vs NLB)?",
            "What is AWS Lambda and when would you use it?",
            "What is S3 and what are its storage classes?",
            "What is RDS vs DynamoDB?",
            "What is CloudFront?",
            "What is IAM in AWS?",
            "What is the principle of least privilege?",
            "What is a subnet (public vs private)?",
            "What is Route 53?",
            "What is EC2 and how do you choose an instance type?",
            "What is Elastic Beanstalk?",
            "What is ECS vs EKS?",
            "What is CloudWatch?",
            "What is a multi-region architecture?"
        ],
        hard: [
            "Design a highly available, fault-tolerant web application on AWS.",
            "Explain the Well-Architected Framework pillars.",
            "How would you reduce AWS costs for a large workload?",
            "Design a serverless data processing pipeline.",
            "What is event-driven architecture on the cloud?",
            "How would you implement disaster recovery in AWS?",
            "What is a Transit Gateway and when would you use it?",
            "Explain VPC peering vs PrivateLink.",
            "How would you secure data in transit and at rest on AWS?",
            "What is AWS Organizations and how do you manage multi-account setups?",
            "Explain how to implement a zero-trust network on cloud.",
            "What is a data lake and how would you build one on AWS?",
            "How would you migrate a monolithic app to microservices on the cloud?",
            "What is FinOps and how do you practice it?",
            "How does Kubernetes work on managed services like EKS?"
        ]
    },

    cybersecurity: {
        easy: [
            "What is cybersecurity?",
            "What is a firewall?",
            "What is encryption?",
            "What is the difference between HTTP and HTTPS?",
            "What is a password hash?",
            "What is phishing?",
            "What is malware?",
            "What is a VPN?",
            "What is two-factor authentication?",
            "What is a vulnerability?",
            "What is a threat vs a risk?",
            "What is social engineering?",
            "What is the principle of least privilege?",
            "What is an SSL certificate?",
            "What is a DDoS attack?"
        ],
        medium: [
            "What is the OWASP Top 10?",
            "What is SQL injection and how do you prevent it?",
            "What is XSS and how do you prevent it?",
            "What is CSRF and how do you protect against it?",
            "What is the difference between symmetric and asymmetric encryption?",
            "What is a man-in-the-middle attack?",
            "What is penetration testing?",
            "What is a CVE?",
            "What is the CIA triad?",
            "What is network sniffing?",
            "What is intrusion detection vs intrusion prevention?",
            "What is a zero-day vulnerability?",
            "What is role-based access control (RBAC)?",
            "What is TLS and how does the handshake work?",
            "What is a security audit?"
        ],
        hard: [
            "Design a secure authentication system from scratch.",
            "Explain how a buffer overflow attack works.",
            "What is PKI (Public Key Infrastructure)?",
            "How would you perform a web application penetration test?",
            "What is threat modeling and how do you apply STRIDE?",
            "Explain OAuth 2.0 and OpenID Connect in depth.",
            "What is a supply chain attack?",
            "How would you respond to a ransomware incident?",
            "What is red team vs blue team?",
            "Explain how DNS poisoning works.",
            "What is SIEM and how would you use it?",
            "How do you secure a Kubernetes cluster?",
            "What is cryptographic key management?",
            "Explain advanced persistent threats (APTs).",
            "How would you design a zero-trust security architecture?"
        ]
    },

    qa: {
        easy: [
            "What is software testing?",
            "What is the difference between manual and automated testing?",
            "What is a test case?",
            "What is a bug?",
            "What is a test plan?",
            "What is black-box testing?",
            "What is white-box testing?",
            "What is regression testing?",
            "What is smoke testing?",
            "What is sanity testing?",
            "What is functional testing?",
            "What is non-functional testing?",
            "What is a defect lifecycle?",
            "What is acceptance testing?",
            "What is a testing environment?"
        ],
        medium: [
            "What is unit testing and how does it differ from integration testing?",
            "What is Selenium and how does it work?",
            "What is Jest and what is it used for?",
            "What is API testing and how do you test APIs?",
            "What is test-driven development (TDD)?",
            "What is behavior-driven development (BDD)?",
            "What is a test suite?",
            "What is mocking in testing?",
            "What is code coverage?",
            "What is load testing vs stress testing?",
            "What is a test automation framework?",
            "What is exploratory testing?",
            "What is the difference between verification and validation?",
            "What is CI integration with automated tests?",
            "What is performance testing?"
        ],
        hard: [
            "Design a test automation strategy for a large e-commerce platform.",
            "How would you handle flaky tests in a CI/CD pipeline?",
            "Explain how to test a microservices architecture.",
            "What is contract testing and how does Pact work?",
            "How would you implement end-to-end testing with Cypress or Playwright?",
            "What is mutation testing?",
            "How do you measure the effectiveness of a QA process?",
            "What is chaos testing and how does it differ from traditional QA?",
            "How would you test a real-time system?",
            "Explain shift-left testing and its impact on SDLC.",
            "How do you test for security vulnerabilities in an application?",
            "What is visual regression testing?",
            "How would you set up test data management for a large test suite?",
            "What is continuous testing and how does it fit in DevOps?",
            "How would you prioritize test cases when time is limited?"
        ]
    },

    business: {
        easy: [
            "What is business analysis?",
            "What is a stakeholder?",
            "What is a requirement?",
            "What is a use case?",
            "What is a BRD (Business Requirements Document)?",
            "What is the difference between functional and non-functional requirements?",
            "What is a process flow diagram?",
            "What is a gap analysis?",
            "What is SWOT analysis?",
            "What is a KPI?",
            "What is a wireframe?",
            "What is Agile?",
            "What is a user story?",
            "What is scope creep?",
            "What is change management?"
        ],
        medium: [
            "How do you gather and document requirements from stakeholders?",
            "What is the difference between a business analyst and a project manager?",
            "What is BPMN and how do you use it?",
            "What is a cost-benefit analysis?",
            "How do you prioritize requirements?",
            "What is MoSCoW prioritization?",
            "What is a feasibility study?",
            "What is root cause analysis?",
            "How do you handle conflicting requirements from stakeholders?",
            "What is an as-is vs to-be process?",
            "What is a data flow diagram?",
            "What is UAT (User Acceptance Testing)?",
            "What is a sprint in Agile?",
            "How do you measure ROI for a project?",
            "What is a risk register?"
        ],
        hard: [
            "How would you manage a large-scale digital transformation project?",
            "Explain how to drive organizational change through business analysis.",
            "How would you align IT projects with business strategy?",
            "Describe how you've used data to influence a business decision.",
            "How do you handle a situation where stakeholders have conflicting priorities?",
            "What is enterprise architecture and how does a BA contribute?",
            "How do you ensure requirements traceability throughout a project?",
            "What is a business capability model?",
            "How would you evaluate a vendor solution against business requirements?",
            "Explain how to facilitate a requirements workshop with 20+ stakeholders.",
            "What is the impact of poor requirements on project delivery?",
            "How do you measure the business value of a completed project?",
            "What is a balanced scorecard?",
            "How do you approach requirements for a greenfield vs legacy system?",
            "Describe your approach to eliciting requirements from resistant stakeholders."
        ]
    },

    pm: {
        easy: [
            "What is product management?",
            "What is a product roadmap?",
            "What is a user story?",
            "What is a product backlog?",
            "What is Agile?",
            "What is a sprint?",
            "What is a KPI?",
            "What is product-market fit?",
            "What is an MVP?",
            "What is user research?",
            "What is a persona?",
            "What is a feature vs a requirement?",
            "What is a stakeholder?",
            "What is OKR?",
            "What is prioritization in product management?"
        ],
        medium: [
            "How do you prioritize features on a product roadmap?",
            "What is the RICE scoring model?",
            "What is MoSCoW prioritization?",
            "How do you conduct user interviews?",
            "What is A/B testing in product management?",
            "How do you define success metrics for a feature?",
            "What is the product lifecycle?",
            "How do you work with engineering teams?",
            "What is a go-to-market strategy?",
            "How do you handle feature requests from sales vs user research?",
            "What is a North Star metric?",
            "What is cohort analysis?",
            "What is funnel analysis?",
            "How do you write a product spec?",
            "What is competitive analysis?"
        ],
        hard: [
            "How would you turn around a struggling product?",
            "Describe how you would build a 0-to-1 product.",
            "How do you balance short-term wins with long-term vision?",
            "How do you make a build vs buy vs partner decision?",
            "Describe your approach to data-driven decision making.",
            "How would you handle a major product failure or bug affecting users?",
            "What is your framework for evaluating new product opportunities?",
            "How do you build alignment across engineering, design, and business?",
            "What is dual-track Agile?",
            "How would you design a monetization strategy for a freemium product?",
            "How do you approach pricing a new product?",
            "Describe how you've used user feedback to change product direction.",
            "How do you manage technical debt as a PM?",
            "What is your approach to sunset a product feature?",
            "How do you create a culture of experimentation in your team?"
        ]
    }
};

// Helper: get N questions for a role+difficulty
export function getQuestions(role, difficulty, count = 5) {
    const key = role.toLowerCase().replace(/\s+/g, "");
    const diff = difficulty.toLowerCase();

    // Map display names to keys
    const roleMap = {
        "frontenddeveloper": "frontend",
        "backenddeveloper": "backend",
        "fullstackdeveloper": "fullstack",
        "reactdeveloper": "react",
        "javadeveloper": "java",
        "pythondeveloper": "python",
        "dataanalyst": "dataanalyst",
        "datascientist": "datascientist",
        "machinelearningengineer": "ml",
        "devopsengineer": "devops",
        "cloudengineer": "cloud",
        "cybersecurityanalyst": "cybersecurity",
        "qaengineer": "qa",
        "businessanalyst": "business",
        "productmanager": "pm",
        "softwareengineer": "fullstack",
        "aiengineer": "ml",
        "nodejsdeveloper": "backend",
        "javascriptdeveloper": "frontend",
    };

    const resolvedRole = roleMap[key] || key;
    const roleBank = fallbackQuestions[resolvedRole] || fallbackQuestions.frontend;
    const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

    const primaryPool = shuffle(roleBank[diff] || roleBank.medium || []);
    const selected = [...primaryPool];
    const seen = new Set(selected);

    if (selected.length < count) {
        const otherDiffs = ["medium", "hard", "easy"].filter((d) => d !== diff);
        for (const d of otherDiffs) {
            for (const q of shuffle(roleBank[d] || [])) {
                if (!seen.has(q)) {
                    seen.add(q);
                    selected.push(q);
                    if (selected.length >= count) break;
                }
            }
            if (selected.length >= count) break;
        }
    }

    if (selected.length < count) {
        const generalPool = shuffle([
            ...(fallbackQuestions.fullstack?.medium || []),
            ...(fallbackQuestions.frontend?.medium || []),
        ]);
        for (const q of generalPool) {
            if (!seen.has(q)) {
                seen.add(q);
                selected.push(q);
                if (selected.length >= count) break;
            }
        }
    }

    return selected.slice(0, count);
}