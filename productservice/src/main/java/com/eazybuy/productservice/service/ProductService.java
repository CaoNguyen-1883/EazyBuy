package com.eazybuy.productservice.service;

import com.eazybuy.productservice.dto.ProductRequest;
import com.eazybuy.productservice.dto.ProductResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;

public interface ProductService {

    Page<ProductResponse> search(String keyword, Long categoryId,
                                 BigDecimal minPrice, BigDecimal maxPrice, Pageable pageable);

    Page<ProductResponse> findAll(Pageable pageable);

    Page<ProductResponse> findByCategoryId(Long categoryId, Pageable pageable);

    ProductResponse findById(Long id);

    ProductResponse create(ProductRequest request);

    ProductResponse update(Long id, ProductRequest request);

    void delete(Long id);

    void decrementStock(Long id, int quantity);

    void incrementStock(Long id, int quantity);
}
