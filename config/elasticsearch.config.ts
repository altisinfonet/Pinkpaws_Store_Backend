import { Client } from "@elastic/elasticsearch";

export const esClient = new Client({
    node: `http://${process.env.ELASTIC_IP}:${process.env.ELASTIC_PORT}`
    // node: `http://192.168.1.101:9200`
});