import {
    ApolloClient,
    InMemoryCache,
    HttpLink
} from "@apollo/client";

import {
    getSession,
    clearSession
} from "./authSession";

const httpLink = new HttpLink({

    uri: "/api/graphql",

    fetch: async (uri, options) => {

        const currentSession = getSession();

        const headers = new Headers(
            options?.headers
        );

        // Add JWT token to GraphQL requests
        if (currentSession?.token) {

            headers.set(
                "Authorization",
                `Bearer ${currentSession.token}`
            );
        }

        const response = await fetch(uri, {

            ...options,

            headers
        });

        // Logout if current token is no longer valid
        if (
            response.status === 401 &&
            currentSession &&
            getSession()?.token === currentSession.token
        ) {

            clearSession();
        }

        return response;
    }
});

const apolloClient = new ApolloClient({

    link: httpLink,
    queryDeduplication: false,

    cache: new InMemoryCache({

        typePolicies: {

            Trade: {

                keyFields: ["tradeId"]

            }
        }
    })
});

export default apolloClient;