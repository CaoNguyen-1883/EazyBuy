package com.eazybuy.productservice.service;

import com.eazybuy.productservice.dto.CategoryRequest;
import com.eazybuy.productservice.dto.CategoryResponse;

import java.util.List;

public interface CategoryService {

    List<CategoryResponse> findAll();

    CategoryResponse findById(Long id);

    CategoryResponse create(CategoryRequest request);

    CategoryResponse update(Long id, CategoryRequest request);

    void delete(Long id);
}
