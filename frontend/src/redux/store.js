import { commonReducer } from "./reducers";
import { applyMiddleware, combineReducers, createStore } from "redux";
import { watchLoginRequests } from "./root-saga";
// import { createLogger } from "redux-logger";
import createSagaMiddleware from "redux-saga";

const rootReducer = combineReducers({
  common: commonReducer,
})

const sagaMiddleware = createSagaMiddleware();

const middlewares = [sagaMiddleware];

// if (process.env.NODE_ENV === 'development') {
//     const logger = createLogger({
//         collapsed: true,
//         duration: true,
//     });
//     middlewares.push(logger);
// }

const store = createStore(rootReducer, applyMiddleware(...middlewares));

// Run the root saga
sagaMiddleware.run(watchLoginRequests);

export default store;