import { Col, Row, Table } from "antd";
import Search from "antd/es/input/Search";
import React, { useCallback, useMemo, useState } from "react";
import { SEARCH_PLACEHOLDER } from "../../strings";

export const SearchTable: React.FC<TableProps> = ({ columns, dataSource, props }) => {
    const [searchTerm, setSearchTerm] = useState('');

    const debouncedSearch = useCallback(
        debounce((value: string) => {
            setSearchTerm(value);
        }, 300),
        []
    );

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        debouncedSearch(e.target.value);
    };

    const filteredDataSource = useMemo(() => {
        if (!searchTerm.trim()) {
            return dataSource;
        }
        const query = searchTerm.toLowerCase();
        return dataSource.filter((item) =>
            Object.values(item).some((value) =>
                String(value).toLowerCase().includes(query)
            )
        );
    }, [dataSource, searchTerm]);

    const { scroll, ...restProps } = props || {};

    return (
        <div style={{ width: '100%' }}>
            <Row justify="end" style={{ marginBottom: 16 }}>
                <Col xs={24} sm={12} md={8} lg={6}>
                    <Search
                        size="middle"
                        placeholder={SEARCH_PLACEHOLDER}
                        onChange={handleSearch}
                        allowClear
                    />
                </Col>
            </Row>
            <Table
                columns={columns}
                dataSource={filteredDataSource}
                scroll={{ x: 'max-content', ...scroll }}
                {...restProps}
            />
        </div>
    )
}

const debounce = (func: Function, wait: number) => {
    let timeout: any;
    return function executedFunction(...args: any) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}
