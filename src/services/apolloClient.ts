import {
    ApolloClient,
    InMemoryCache,
    HttpLink
} from "@apollo/client";

const apolloClient = new ApolloClient({

    link: new HttpLink({
        uri: "/api/graphql"
    }),

    cache: new InMemoryCache({
        typePolicies: {
            Trade: {
                keyFields: ["tradeId"]
            }
        }
    })
});

export default apolloClient;